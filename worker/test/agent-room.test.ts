import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../src/agentShare", () => ({
  snapshotForRoom: async () => ({ name: "Friend", instructions: "दोस्त का गोपनीय नियम", language: "hi" }),
}));

const spend = vi.fn<(db: unknown, user: string, amount: number, ref: string) => Promise<boolean>>();
const refund = vi.fn<(db: unknown, user: string, amount: number, ref: string) => Promise<void>>();
const ask = vi.fn<(env: unknown, opts: { system: string; user: string }) => Promise<string>>();

vi.mock("../src/credits", () => ({
  ensureWallet: async () => undefined,
  spendCredits: (db: unknown, user: string, amount: number, ref: string) => spend(db, user, amount, ref),
  grantTopupCredits: (db: unknown, user: string, amount: number, ref: string) => refund(db, user, amount, ref),
}));
vi.mock("../src/providers/groq-text", () => ({
  askGroqText: (env: unknown, opts: { system: string; user: string }) => ask(env, opts),
}));

import {
  ROOM_MAX_MEMBERS,
  addUserMessage,
  agentTurnSystem,
  cleanSay,
  cleanTopic,
  createRoom,
  joinRoom,
  TURN_MAX_CHARS,
  VERDICT_SYSTEM,
  makeVerdict,
  addGuestAgent,
  shareTokenFrom,
  AUTO_MESSAGES,
  istDayStartIso,
  reopenRoom,
  updateRoomTopic,
  plainVerdict,
  publicState,
  runRound,
  tighten,
  transcriptText,
  type MemberRow,
  type MessageRow,
  type RoomRow,
} from "../src/agentRoom";
import type { Env } from "../src/env";
import type { SupabaseClient } from "../src/supabase";

type Row = Record<string, unknown>;

// Chhota in-memory database: PostgREST jaisi eq./gt. filter, insert, update.
function fakeDb() {
  const tables: Record<string, Row[]> = {};
  let seq = 0;
  let n = 0;
  const rows = (t: string) => (tables[t] ??= []);
  const match = (r: Row, query: string) =>
    query.split("&").every((part) => {
      const [k, v] = [part.slice(0, part.indexOf("=")), part.slice(part.indexOf("=") + 1)];
      if (["select", "order", "limit"].includes(k)) return true;
      if (v.startsWith("eq.")) return String(r[k]) === v.slice(3);
      if (v.startsWith("gt.")) return Number(r[k]) > Number(v.slice(3));
      return true;
    });
  const db = {
    async select(t: string, q: string) {
      return rows(t).filter((r) => match(r, q)).map((r) => ({ ...r }));
    },
    async insert(t: string, row: Row) {
      const r = { id: `id-${++n}`, status: "open", rounds_done: 0, verdict: null, joined_at: String(n).padStart(4, "0"), ...row, ...(t === "agent_room_messages" ? { seq: ++seq } : {}) };
      rows(t).push(r);
      return [{ ...r }];
    },
    async update(t: string, q: string, patch: Row) {
      const hit = rows(t).filter((r) => match(r, q));
      hit.forEach((r) => Object.assign(r, patch));
      return hit.map((r) => ({ ...r }));
    },
  } as unknown as SupabaseClient;
  return { db, tables };
}

function fakeEnv() {
  const kv = new Map<string, string>();
  const env = {
    GROQ_API_KEY: "k",
    STATE: {
      get: async (k: string) => kv.get(k) ?? null,
      put: async (k: string, v: string) => void kv.set(k, v),
      delete: async (k: string) => void kv.delete(k),
    },
  } as unknown as Env;
  return { env, kv };
}

beforeEach(() => {
  spend.mockReset().mockResolvedValue(true);
  refund.mockReset().mockResolvedValue(undefined);
  ask.mockReset().mockResolvedValue("मेरी राय: ये ठीक है।");
});

describe("room input safai", () => {
  it("khaali vishay ya baat nahi chalti", () => {
    expect(() => cleanTopic("  ")).toThrow();
    expect(() => cleanSay(undefined)).toThrow();
    expect(cleanTopic("  Reliance ख़रीदें?  ")).toBe("Reliance ख़रीदें?");
    expect(Array.from(cleanTopic("क".repeat(999))).length).toBe(300);
  });
});

describe("publicState (privacy)", () => {
  const room: RoomRow = { id: "r", owner_id: "u1", code: "c".repeat(24), topic: "T", status: "open", rounds_done: 0, verdict: null, created_at: "" };
  const members: MemberRow[] = [
    { id: "m1", room_id: "r", user_id: "u1", display_name: "Ravi", agent_name: "Investor", agent_instructions: "GUPT-NIRDESH-1", language: "hi", joined_at: "" },
    { id: "m2", room_id: "r", user_id: "u2", display_name: "Amit", agent_name: "CA", agent_instructions: "GUPT-NIRDESH-2", language: "hi", joined_at: "" },
  ];
  const messages: MessageRow[] = [
    { seq: 1, room_id: "r", member_id: "m1", role: "user", speaker: "Ravi", content: "hi", created_at: "" },
    { seq: 2, room_id: "r", member_id: "m2", role: "agent", speaker: "CA", content: "ok", created_at: "" },
  ];
  it("kisi ke agent ka nirdesh bahar nahi jaata", () => {
    const text = JSON.stringify(publicState(room, members, messages, "u2"));
    expect(text).not.toContain("GUPT-NIRDESH");
    expect(text).not.toContain("user_id");
  });
  it("is_me, is_owner aur mine sahi lagte hain", () => {
    const s = publicState(room, members, messages, "u1");
    expect(s.room.is_owner).toBe(true);
    expect(s.members.find((m) => m.name === "Ravi")?.is_me).toBe(true);
    expect(s.messages[0]?.mine).toBe(true);
    expect(publicState(room, members, messages, "u2").room.is_owner).toBe(false);
  });
});

describe("tighten", () => {
  it("chhota jawab jaisa ka taisa", () => {
    expect(tighten("पहला पंच। दूसरा कारण।")).toBe("पहला पंच। दूसरा कारण।");
  });
  it("3 vakya se zyada kaat deta hai", () => {
    expect(tighten("एक। दो। तीन। चार। पाँच।")).toBe("एक। दो। तीन।");
  });
  it("markdown, bullet aur nayi pankti hatata hai", () => {
    expect(tighten("**राय:** रुकें।\n- कारण एक\n- कारण दो")).toBe("राय: रुकें। कारण एक कारण दो");
    expect(tighten("## शीर्षक\nसीधी बात।")).toBe("शीर्षक सीधी बात।");
  });
  it("lamba paragraph vakya ki seema par ruk jaata hai", () => {
    const s = "यह एक काफ़ी लंबा वाक्य है जो बहुत सारी बातें कहता है। ".repeat(10);
    const out = tighten(s);
    expect(Array.from(out).length).toBeLessThanOrEqual(TURN_MAX_CHARS);
    expect(out.endsWith("।")).toBe(true);
  });
  it("ek hi bahut lamba vakya shabd par kaat kar '…' lagata hai", () => {
    const out = tighten("शब्द ".repeat(200));
    expect(Array.from(out).length).toBeLessThanOrEqual(TURN_MAX_CHARS + 1);
    expect(out.endsWith("…")).toBe(true);
  });
  it("khaali ya sirf markdown ho to khaali", () => {
    expect(tighten("   ")).toBe("");
    expect(tighten("```code```")).toBe("");
  });
});

describe("plainVerdict", () => {
  it("bold/heading hatata hai, panktiyan rakhta hai", () => {
    expect(plainVerdict("## फ़ैसला\n**रुकें।**\n\n\n\n- Investor: सावधान")).toBe("फ़ैसला\nरुकें।\n\n• Investor: सावधान");
  });
});

describe("prompt", () => {
  it("agent ka apna nirdesh, vishay aur baaki naam prompt mein", () => {
    const sys = agentTurnSystem({ agent_name: "CA", agent_instructions: "आप CA हैं।", language: "hi" }, ["Investor"], "Reliance?", new Date("2026-12-19T00:00:00Z"));
    expect(sys).toContain("आप CA हैं।");
    expect(sys).toContain("Reliance?");
    expect(sys).toContain("Investor");
    expect(sys).toContain("2026");
  });
  it("chhota aur punchy: 2-3 pankti ka niyam, lambe nirdesh se upar", () => {
    const longRole = "आप एक विस्तृत विश्लेषण देने वाले एजेंट हैं। " + "हर जवाब में सभी बिंदु विस्तार से समझाएँ। ".repeat(5);
    const sys = agentTurnSystem({ agent_name: "CA", agent_instructions: longRole, language: "hi" }, ["Investor"], "T", new Date("2026-12-19T00:00:00Z"));
    expect(sys).toContain("2-3 छोटी पंक्तियाँ");
    expect(sys).toContain("40 शब्द");
    expect(sys).toContain("पंच");
    expect(sys).toContain("नाम लेकर");
    // room ke niyam agent ke apne (lambe) nirdesh ke BAAD aate hain, taaki wahi jeete
    expect(sys.indexOf("रूम के नियम")).toBeGreaterThan(sys.indexOf("विस्तृत विश्लेषण"));
    expect(sys).not.toContain("80 शब्द");
  });
  it("transcript aakhri sandesh rakhta hai", () => {
    const msgs = Array.from({ length: 30 }, (_, i) => ({ speaker: "A", role: "agent" as const, content: `m${i}` }));
    const t = transcriptText(msgs, 3);
    expect(t).toBe("A: m27\nA: m28\nA: m29");
  });
});

describe("room ka poora flow", () => {
  async function setup() {
    const { db, tables } = fakeDb();
    const { env, kv } = fakeEnv();
    const code = await createRoom(db, "u1", "Reliance ख़रीदें?", null);
    await joinRoom(db, "u2", code, null);
    return { db, tables, env, kv, code };
  }

  it("join: dobara join karne par member dobara nahi banta; bhar jaye to error", async () => {
    const { db, tables, code } = await setup();
    await joinRoom(db, "u2", code, null);
    expect(tables["agent_room_members"]).toHaveLength(2);
    for (let i = 3; i <= ROOM_MAX_MEMBERS; i++) await joinRoom(db, `u${i}`, code, null);
    await expect(joinRoom(db, "u9", code, null)).rejects.toThrow();
  });

  it("round: har member ek baar bolta hai, har ek ke liye alag ref se 1 credit", async () => {
    const { db, tables, env, code } = await setup();
    const res = await runRound(env, db, "u1", code);
    expect(res).toMatchObject({ spoke: 2, stopped: null, agreed: false, agent_total: 2 });
    expect(tables["agent_room_messages"]).toHaveLength(2);
    expect(spend).toHaveBeenCalledTimes(2);
    expect(new Set(spend.mock.calls.map((c) => c[3])).size).toBe(2);
    expect(spend.mock.calls.every((c) => c[1] === "u1" && c[2] === 1)).toBe(true);
    expect(tables["agent_rooms"]?.[0]?.rounds_done).toBe(1);
  });

  it("round ke baad save hua sandesh bhi chhota hota hai", async () => {
    const { db, tables, env, code } = await setup();
    ask.mockResolvedValue("## राय\n- **पहली बात।** दूसरी बात। तीसरी बात। चौथी बात। पाँचवीं बात।");
    await runRound(env, db, "u1", code);
    const saved = (tables["agent_room_messages"] ?? []).map((m) => String(m["content"]));
    expect(saved).toHaveLength(2);
    for (const c of saved) {
      expect(c).not.toMatch(/[#*]/);
      expect(c).toBe("राय पहली बात। दूसरी बात। तीसरी बात।");
    }
  });

  it("round: credits kam hon to wahin ruk jaata hai", async () => {
    const { db, tables, env, code } = await setup();
    spend.mockResolvedValueOnce(true).mockResolvedValueOnce(false);
    const res = await runRound(env, db, "u1", code);
    expect(res).toMatchObject({ spoke: 1, stopped: "credits" });
    expect(tables["agent_room_messages"]).toHaveLength(1);
  });

  it("round: model fail ho to credit wapas aur 'error'", async () => {
    const { db, env, code } = await setup();
    ask.mockRejectedValueOnce(new Error("boom"));
    const res = await runRound(env, db, "u1", code);
    expect(res).toMatchObject({ spoke: 0, stopped: "error" });
    expect(refund).toHaveBeenCalledTimes(1);
  });

  it("round: chalti hui baari ke dauran dusri baari nahi", async () => {
    const { db, env, kv, code } = await setup();
    const roomId = (await db.select<{ id: string }>("agent_rooms", `code=eq.${code}`))[0]?.id;
    kv.set(`room_round:${roomId}`, "1");
    await expect(runRound(env, db, "u2", code)).rejects.toThrow();
  });

  it("round: lock hamesha hat jaata hai (error par bhi)", async () => {
    const { db, env, kv, code } = await setup();
    ask.mockRejectedValueOnce(new Error("boom"));
    await runRound(env, db, "u1", code);
    expect([...kv.keys()].filter((k) => k.startsWith("room_round:"))).toHaveLength(0);
  });

  it("member na ho to round/say/verdict nahi", async () => {
    const { db, env, code } = await setup();
    await expect(runRound(env, db, "stranger", code)).rejects.toThrow();
    await expect(addUserMessage(db, "stranger", code, "hi")).rejects.toThrow();
    await expect(makeVerdict(env, db, "stranger", code)).rejects.toThrow();
  });

  it("verdict: bina charcha ke nahi; charcha ke baad room band, credit ek baar", async () => {
    const { db, tables, env, code } = await setup();
    await expect(makeVerdict(env, db, "u1", code)).rejects.toThrow();
    await runRound(env, db, "u1", code);
    spend.mockClear();
    ask.mockResolvedValueOnce("निष्कर्ष: रुकें।");
    expect(await makeVerdict(env, db, "u1", code)).toBe("निष्कर्ष: रुकें।");
    expect(spend).toHaveBeenCalledTimes(1);
    expect(tables["agent_rooms"]?.[0]?.status).toBe("closed");
    // dobara maangne par wahi, bina naye credit ke
    expect(await makeVerdict(env, db, "u2", code)).toBe("निष्कर्ष: रुकें।");
    expect(spend).toHaveBeenCalledTimes(1);
    // band room mein nayi baari nahi
    await expect(runRound(env, db, "u1", code)).rejects.toThrow();
  });

  it("say: member ki baat judti hai", async () => {
    const { db, tables, code } = await setup();
    await addUserMessage(db, "u2", code, "मेरा बजट 5 लाख है");
    expect(tables["agent_room_messages"]?.[0]).toMatchObject({ role: "user", content: "मेरा बजट 5 लाख है" });
  });

  describe("auto-stop, reopen, limits", () => {
  it("do agents sahmat hon to agreed=true (judge ka YES)", async () => {
    const { db, env, code } = await setup();
    ask.mockReset().mockResolvedValueOnce("मेरी राय: हाँ।").mockResolvedValueOnce("मैं सहमत हूँ।").mockResolvedValueOnce("YES");
    const res = await runRound(env, db, "u1", code);
    expect(res.agreed).toBe(true);
    expect(res.agent_total).toBe(2);
  });
  it("judge NO ya error ho to agreed=false", async () => {
    const { db, env, code } = await setup();
    ask.mockReset().mockResolvedValueOnce("एक।").mockResolvedValueOnce("दो।").mockResolvedValueOnce("NO");
    expect((await runRound(env, db, "u1", code)).agreed).toBe(false);
    ask.mockReset().mockResolvedValueOnce("एक।").mockResolvedValueOnce("दो।").mockRejectedValueOnce(new Error("x"));
    expect((await runRound(env, db, "u1", code)).agreed).toBe(false);
  });
  it("auto-stop ki seema 6 sandesh: AUTO_MESSAGES constant", () => {
    expect(AUTO_MESSAGES).toBe(6);
  });
  it("verdict ke baad reopen: room phir khulta hai, nishkarsh hat jaata hai", async () => {
    const { db, tables, env, code } = await setup();
    await runRound(env, db, "u1", code);
    ask.mockResolvedValueOnce("पंक्ति 1\nपंक्ति 2\nपंक्ति 3");
    await makeVerdict(env, db, "u1", code);
    expect(tables["agent_rooms"]?.[0]?.status).toBe("closed");
    await reopenRoom(db, "u1", code);
    expect(tables["agent_rooms"]?.[0]).toMatchObject({ status: "open", verdict: null });
    expect(await runRound(env, db, "u2", code)).toMatchObject({ spoke: 2, stopped: null });
  });
  it("reopen: member nahi to nahi", async () => {
    const { db, env, code } = await setup();
    await runRound(env, db, "u1", code);
    await expect(reopenRoom(db, "stranger", code)).rejects.toThrow();
  });
  it("IST din ki shuruaat: 00:03Z (= 05:33 IST) ka din 18:30Z par shuru", () => {
    expect(istDayStartIso(Date.parse("2026-12-20T00:03:00Z"))).toBe("2026-12-19T18:30:00.000Z");
    expect(istDayStartIso(Date.parse("2026-12-19T20:00:00Z"))).toBe("2026-12-19T18:30:00.000Z");
  });
  it("ek room mein adhiktam 3 agent", () => {
    expect(ROOM_MAX_MEMBERS).toBe(3);
  });
  it("nishkarsh prompt theek 3 panktiyon ka", () => {
    expect(VERDICT_SYSTEM).toContain("ठीक 3 पंक्तियों");
    expect(VERDICT_SYSTEM).toContain("पंक्ति 3");
  });

  });

  describe("dost ka agent (guest seat)", () => {
    it("malik dost ke share link se guest seat jodta hai; naam dikhta hai, nirdesh nahi", async () => {
      const { db, tables, code } = await setup();
      await addGuestAgent(db, "u1", code, "a".repeat(24));
      expect((tables["agent_room_members"] ?? []).at(-1)).toMatchObject({ user_id: "u1", agent_name: "Friend", guest: true });
      const state = publicState(tables["agent_rooms"]?.[0] as never, (tables["agent_room_members"] ?? []) as never, [], "u1");
      expect(state.members.find((m) => m.guest)).toMatchObject({ agent_name: "Friend", is_me: false });
      expect(JSON.stringify(state)).not.toContain("गोपनीय");
    });
    it("malik ke alawa koi guest nahi jod sakta", async () => {
      const { db, code } = await setup();
      await joinRoom(db, "u2", code, null);
      await expect(addGuestAgent(db, "u2", code, "a".repeat(24))).rejects.toThrow();
    });
    it("guest bhi seema mein ginta hai: bhari room mein nahi", async () => {
      const { db, code } = await setup(); // 2 sadasya (malik + u2)
      await addGuestAgent(db, "u1", code, "a".repeat(24)); // 3 ho gaye
      await expect(addGuestAgent(db, "u1", code, "a".repeat(24))).rejects.toThrow();
    });
    it("link se token nikalta hai; galat link par error", () => {
      expect(shareTokenFrom("https://www.sthamly.com/agent/" + "b".repeat(24))).toBe("b".repeat(24));
      expect(shareTokenFrom("b".repeat(24))).toBe("b".repeat(24));
      expect(() => shareTokenFrom("nahi")).toThrow();
    });
    it("guest seat ka user message nahi; malik ki seat hi bolti hai", async () => {
      const { db, tables, code } = await setup();
      await addGuestAgent(db, "u1", code, "a".repeat(24));
      await addUserMessage(db, "u1", code, "मेरी बात");
      expect(tables["agent_room_messages"]?.[0]?.member_id).toBe(tables["agent_room_members"]?.[0]?.id);
    });
  });

  describe("muft room, vishay badalna", () => {
    it("free plan: room ka malik apne muft room mein credit nahi katta", async () => {
      const { db, env, code } = await setup();
      await runRound(env, db, "u1", code, "free");
      expect(spend).not.toHaveBeenCalled();
    });
    it("free plan: member (malik nahi) dabaye to credit katta hai", async () => {
      const { db, env, code } = await setup();
      await joinRoom(db, "u2", code, null);
      spend.mockClear();
      await runRound(env, db, "u2", code, "free");
      expect(spend).toHaveBeenCalledTimes(2);
    });
    it("free room par sandesh ki seema 10, phir 'limit'", async () => {
      const { db, tables, env, code } = await setup();
      const roomId = tables["agent_rooms"]?.[0]?.id as string;
      for (let i = 0; i < 10; i++) {
        await db.insert("agent_room_messages", { room_id: roomId, role: "agent", speaker: "X", content: `m${i}` });
      }
      expect(await runRound(env, db, "u1", code, "free")).toMatchObject({ spoke: 0, stopped: "limit" });
    });
    it("paid plan: credit hi katta hai (purana vyavhaar)", async () => {
      const { db, env, code } = await setup();
      await runRound(env, db, "u1", code, "paid");
      expect(spend).toHaveBeenCalledTimes(2);
    });
    it("vishay: charcha se pehle badal sakte hain", async () => {
      const { db, tables, code } = await setup();
      await joinRoom(db, "u2", code, null);
      await updateRoomTopic(db, "u2", code, "नया विषय");
      expect(tables["agent_rooms"]?.[0]?.topic).toBe("नया विषय");
    });
    it("vishay: charcha shuru hone ke baad nahi, aur non-member nahi", async () => {
      const { db, env, code } = await setup();
      await expect(updateRoomTopic(db, "stranger", code, "x")).rejects.toThrow();
      await runRound(env, db, "u1", code);
      await expect(updateRoomTopic(db, "u1", code, "x")).rejects.toThrow();
    });
  });
});
