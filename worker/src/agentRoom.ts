// Sthamly worker: Agent Room. Dost apne agents ke saath ek topic par charcha karte hain.
// Sab login ke saath (/api/user/rooms/...). Room code unguessable hai (invite link mein).
// Kisi member ke agent ka nirdesh (instructions) dusre members ko kabhi nahi jaata.
// Credits: jo "अगली बारी" dabata hai wahi har agent-jawab ke liye 1 credit deta hai; nishkarsh ke 2 credit.

import type { Env } from "./env";
import type { SupabaseClient } from "./supabase";
import { ApiError } from "./errors";
import { askGroqText } from "./providers/groq-text";
import { newShareToken, isShareToken } from "./share";
import { ensureWallet, grantTopupCredits, spendCredits } from "./credits";
import { dateNote } from "./routes/chat";
import { listCustomAgents } from "./customAgents";

export const ROOM_MAX_MEMBERS = 4;
export const ROOM_MAX_AGENT_MESSAGES = 24;
export const ROOM_MAX_USER_MESSAGES = 20;
export const ROOM_TURN_CREDITS = 1;
export const ROOM_VERDICT_CREDITS = 2;
export const TOPIC_MAX = 300;
export const SAY_MAX = 500;

const MODEL = "openai/gpt-oss-120b";
const TURN_TOKENS = 500;
const VERDICT_TOKENS = 700;
const CONTEXT_MESSAGES = 14;
const GONE = "यह रूम नहीं मिला।";

export interface RoomRow {
  id: string;
  owner_id: string;
  code: string;
  topic: string;
  status: "open" | "closed";
  rounds_done: number;
  verdict: string | null;
  created_at: string;
}

export interface MemberRow {
  id: string;
  room_id: string;
  user_id: string;
  display_name: string;
  agent_name: string;
  agent_instructions: string;
  language: string;
  joined_at: string;
}

export interface MessageRow {
  seq: number;
  room_id: string;
  member_id: string | null;
  role: "user" | "agent";
  speaker: string;
  content: string;
  created_at: string;
}

function clean(v: unknown, max: number): string {
  if (typeof v !== "string") return "";
  return Array.from(v.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "").trim()).slice(0, max).join("");
}

export function cleanTopic(v: unknown): string {
  const t = clean(v, TOPIC_MAX);
  if (t.length === 0) throw new ApiError("invalid_request", "चर्चा का विषय लिखें।");
  return t;
}

export function cleanSay(v: unknown): string {
  const t = clean(v, SAY_MAX);
  if (t.length === 0) throw new ApiError("invalid_request", "अपनी बात लिखें।");
  return t;
}

// Agent ke bolne ka nirdesh: room mein baaki agents se baat, chhota jawab, apna role na chhode.
export function agentTurnSystem(member: Pick<MemberRow, "agent_name" | "agent_instructions" | "language">, others: string[], topic: string, now: Date): string {
  const role = member.agent_instructions.trim() || `आप "${member.agent_name}" हैं। साफ़, सीधा और ईमानदार जवाब दें।`;
  const lang =
    member.language === "en"
      ? "Reply in English."
      : member.language === "hinglish"
        ? "Reply in Hinglish (Hindi in Roman script)."
        : "जवाब हिंदी (देवनागरी) में दें।";
  return [
    role,
    `आप एक चर्चा-रूम में हैं। विषय: ${topic}`,
    others.length > 0 ? `रूम में बाकी: ${others.join(", ")}.` : "",
    "अपनी भूमिका के हिसाब से अपनी राय दें। दूसरों की बात से सहमत या असहमत हों, कारण के साथ। नई बात जोड़ें, दोहराएँ नहीं।",
    "जवाब 80 शब्दों तक रखें। अपना नाम या 'मैं <नाम> हूँ' मत लिखें। पक्की जानकारी न हो तो अंदाज़ा न लगाएँ।",
    lang,
    dateNote(member.language === "en" ? "en" : "hi", now),
  ]
    .filter(Boolean)
    .join("\n");
}

export function transcriptText(messages: Pick<MessageRow, "speaker" | "role" | "content">[], limit = CONTEXT_MESSAGES): string {
  return messages
    .slice(-limit)
    .map((m) => `${m.role === "user" ? "[सदस्य] " : ""}${m.speaker}: ${m.content}`)
    .join("\n");
}

export const VERDICT_SYSTEM =
  "आप चर्चा के निष्पक्ष सारांशकार हैं। नीचे एक रूम की चर्चा है। ऐसा 'निष्कर्ष' लिखें: " +
  "1) फ़ैसला या सबसे मज़बूत नतीजा (2-3 वाक्य), 2) हर एजेंट की मुख्य बात एक पंक्ति में (नाम: बात), 3) अगला कदम (1-2 बिंदु)। " +
  "सिर्फ़ चर्चा में आई बातें लें, अपनी ओर से नई जानकारी या आँकड़े न जोड़ें। 220 शब्दों तक। " +
  "वित्त, कानून या स्वास्थ्य जैसा विषय हो तो आख़िर में एक पंक्ति: 'यह जानकारी सलाह नहीं है।' चर्चा की भाषा में लिखें।";

// Client ko jaane wali state: members ke agent ka nirdesh kabhi nahi.
export function publicState(
  room: RoomRow,
  members: MemberRow[],
  messages: MessageRow[],
  viewerUserId: string,
): {
  room: { code: string; topic: string; status: string; rounds_done: number; verdict: string | null; is_owner: boolean };
  members: { id: string; name: string; agent_name: string; is_me: boolean }[];
  messages: { seq: number; role: string; speaker: string; content: string; mine: boolean }[];
  limits: { max_members: number; max_agent_messages: number; turn_credits: number; verdict_credits: number };
} {
  const mine = new Set(members.filter((m) => m.user_id === viewerUserId).map((m) => m.id));
  return {
    room: {
      code: room.code,
      topic: room.topic,
      status: room.status,
      rounds_done: room.rounds_done,
      verdict: room.verdict,
      is_owner: room.owner_id === viewerUserId,
    },
    members: members.map((m) => ({ id: m.id, name: m.display_name, agent_name: m.agent_name, is_me: m.user_id === viewerUserId })),
    messages: messages.map((m) => ({
      seq: m.seq,
      role: m.role,
      speaker: m.speaker,
      content: m.content,
      mine: m.member_id !== null && mine.has(m.member_id) && m.role === "user",
    })),
    limits: {
      max_members: ROOM_MAX_MEMBERS,
      max_agent_messages: ROOM_MAX_AGENT_MESSAGES,
      turn_credits: ROOM_TURN_CREDITS,
      verdict_credits: ROOM_VERDICT_CREDITS,
    },
  };
}

async function displayNameOf(db: SupabaseClient, userId: string): Promise<string> {
  const rows = await db.select<{ display_name: string | null }>("profiles", `user_id=eq.${userId}&select=display_name`);
  const n = (rows[0]?.display_name ?? "").trim();
  return n.length > 0 ? Array.from(n).slice(0, 30).join("") : "दोस्त";
}

// Member banne ke liye agent ki copy. agentId null = "सामान्य".
async function agentCopy(
  db: SupabaseClient,
  userId: string,
  agentId: unknown,
): Promise<{ agent_name: string; agent_instructions: string; language: string }> {
  if (agentId === null || agentId === undefined || agentId === "") {
    return { agent_name: "सामान्य", agent_instructions: "", language: "hi" };
  }
  const agent = (await listCustomAgents(db, userId)).find((a) => a.id === agentId);
  if (!agent) throw new ApiError("invalid_request", "यह एजेंट नहीं मिला।");
  return { agent_name: agent.name, agent_instructions: agent.instructions, language: agent.language };
}

export async function getRoom(db: SupabaseClient, code: string): Promise<RoomRow> {
  if (!isShareToken(code)) throw new ApiError("invalid_request", GONE);
  const rows = await db.select<RoomRow>(
    "agent_rooms",
    `code=eq.${code}&select=id,owner_id,code,topic,status,rounds_done,verdict,created_at`,
  );
  const room = rows[0];
  if (!room) throw new ApiError("invalid_request", GONE);
  return room;
}

export function listMembers(db: SupabaseClient, roomId: string): Promise<MemberRow[]> {
  return db.select<MemberRow>(
    "agent_room_members",
    `room_id=eq.${roomId}&select=id,room_id,user_id,display_name,agent_name,agent_instructions,language,joined_at&order=joined_at.asc`,
  );
}

export function listRoomMessages(db: SupabaseClient, roomId: string, after = 0): Promise<MessageRow[]> {
  return db.select<MessageRow>(
    "agent_room_messages",
    `room_id=eq.${roomId}&seq=gt.${Math.max(0, Math.floor(after))}&select=seq,room_id,member_id,role,speaker,content,created_at&order=seq.asc&limit=200`,
  );
}

export async function createRoom(db: SupabaseClient, userId: string, topic: string, agentId: unknown): Promise<string> {
  const copy = await agentCopy(db, userId, agentId);
  const code = newShareToken();
  const rooms = await db.insert<RoomRow>("agent_rooms", { owner_id: userId, code, topic });
  const room = rooms[0];
  if (!room) throw new ApiError("internal");
  await db.insert("agent_room_members", { room_id: room.id, user_id: userId, display_name: await displayNameOf(db, userId), ...copy });
  return code;
}

export async function joinRoom(db: SupabaseClient, userId: string, code: string, agentId: unknown): Promise<void> {
  const room = await getRoom(db, code);
  if (room.status !== "open") throw new ApiError("invalid_request", "यह रूम बंद हो चुका है।");
  const members = await listMembers(db, room.id);
  if (members.some((m) => m.user_id === userId)) return;
  if (members.length >= ROOM_MAX_MEMBERS) throw new ApiError("invalid_request", `रूम भर गया है (ज़्यादा से ज़्यादा ${ROOM_MAX_MEMBERS} सदस्य)।`);
  const copy = await agentCopy(db, userId, agentId);
  await db.insert("agent_room_members", { room_id: room.id, user_id: userId, display_name: await displayNameOf(db, userId), ...copy });
}

export async function addUserMessage(db: SupabaseClient, userId: string, code: string, text: string): Promise<void> {
  const room = await getRoom(db, code);
  if (room.status !== "open") throw new ApiError("invalid_request", "यह रूम बंद हो चुका है।");
  const member = (await listMembers(db, room.id)).find((m) => m.user_id === userId);
  if (!member) throw new ApiError("invalid_request", "पहले इस रूम में जुड़ें।");
  const all = await listRoomMessages(db, room.id);
  if (all.filter((m) => m.role === "user").length >= ROOM_MAX_USER_MESSAGES) {
    throw new ApiError("invalid_request", "इस रूम में अपनी बातों की सीमा पूरी हो गई।");
  }
  await db.insert("agent_room_messages", { room_id: room.id, member_id: member.id, role: "user", speaker: member.display_name, content: text });
}

export interface RoundResult {
  spoke: number;
  stopped: "credits" | "limit" | "error" | null;
}

// Ek बारी: हर member ka agent ek baar bolta hai (join ke kram mein). Credits jo dabata hai uske.
export async function runRound(env: Env, db: SupabaseClient, userId: string, code: string): Promise<RoundResult> {
  const room = await getRoom(db, code);
  if (room.status !== "open") throw new ApiError("invalid_request", "यह रूम बंद हो चुका है।");
  const members = await listMembers(db, room.id);
  if (!members.some((m) => m.user_id === userId)) throw new ApiError("invalid_request", "पहले इस रूम में जुड़ें।");
  if (!env.GROQ_API_KEY) throw new ApiError("provider_unavailable");

  // Ek samay mein ek hi बारी (dusre member ke double-tap se do baar na chale).
  const lockKey = `room_round:${room.id}`;
  if (await env.STATE.get(lockKey)) throw new ApiError("invalid_request", "बारी चल रही है, थोड़ा रुकें।");
  await env.STATE.put(lockKey, "1", { expirationTtl: 90 });

  try {
    await ensureWallet(db, userId); // naye free user ka wallet (welcome credits) pehle ban jaye
    const roundNo = room.rounds_done + 1;
    let history = await listRoomMessages(db, room.id);
    let agentCount = history.filter((m) => m.role === "agent").length;
    let spoke = 0;
    for (const member of members) {
      if (agentCount >= ROOM_MAX_AGENT_MESSAGES) return { spoke, stopped: "limit" };
      const ref = `room:${room.id}:r${roundNo}:${member.id}`;
      const paid = await spendCredits(db, userId, ROOM_TURN_CREDITS, ref);
      if (!paid) return { spoke, stopped: "credits" };
      let text = "";
      try {
        text = clean(
          await askGroqText(env, {
            model: MODEL,
            system: agentTurnSystem(member, members.filter((x) => x.id !== member.id).map((x) => x.agent_name), room.topic, new Date()),
            user: `चर्चा अब तक:\n${transcriptText(history)}\n\nअब ${member.agent_name} की बारी है। अपना जवाब दें।`,
            maxTokens: TURN_TOKENS,
            signal: AbortSignal.timeout(40_000),
          }),
          1200,
        );
      } catch {
        text = "";
      }
      if (text.length === 0) {
        await grantTopupCredits(db, userId, ROOM_TURN_CREDITS, `room_refund:${ref}`);
        return { spoke, stopped: "error" };
      }
      await db.insert("agent_room_messages", { room_id: room.id, member_id: member.id, role: "agent", speaker: member.agent_name, content: text });
      history = [...history, { seq: 0, room_id: room.id, member_id: member.id, role: "agent", speaker: member.agent_name, content: text, created_at: "" }];
      agentCount += 1;
      spoke += 1;
    }
    if (spoke > 0) await db.update("agent_rooms", `id=eq.${room.id}`, { rounds_done: roundNo });
    return { spoke, stopped: null };
  } finally {
    await env.STATE.delete(lockKey);
  }
}

// Nishkarsh (Final Verdict): room band hota hai. Pehle se bana ho to wahi (credit dobara nahi).
export async function makeVerdict(env: Env, db: SupabaseClient, userId: string, code: string): Promise<string> {
  const room = await getRoom(db, code);
  const members = await listMembers(db, room.id);
  if (!members.some((m) => m.user_id === userId)) throw new ApiError("invalid_request", "पहले इस रूम में जुड़ें।");
  if (room.verdict) return room.verdict;
  const history = await listRoomMessages(db, room.id);
  if (history.filter((m) => m.role === "agent").length < 2) {
    throw new ApiError("invalid_request", "निष्कर्ष के लिए पहले कम से कम एक बारी चलाएँ।");
  }
  if (!env.GROQ_API_KEY) throw new ApiError("provider_unavailable");
  const ref = `room_verdict:${room.id}`;
  await ensureWallet(db, userId);
  if (!(await spendCredits(db, userId, ROOM_VERDICT_CREDITS, ref))) {
    throw new ApiError("invalid_request", "निष्कर्ष के लिए क्रेडिट कम हैं।");
  }
  let verdict = "";
  try {
    verdict = clean(
      await askGroqText(env, {
        model: MODEL,
        system: VERDICT_SYSTEM,
        user: `विषय: ${room.topic}\n\nचर्चा:\n${transcriptText(history, 60)}`,
        maxTokens: VERDICT_TOKENS,
        signal: AbortSignal.timeout(40_000),
      }),
      2500,
    );
  } catch {
    verdict = "";
  }
  if (verdict.length === 0) {
    await grantTopupCredits(db, userId, ROOM_VERDICT_CREDITS, `room_refund:${ref}`);
    throw new ApiError("provider_unavailable");
  }
  await db.update("agent_rooms", `id=eq.${room.id}`, { verdict, verdict_at: new Date().toISOString(), status: "closed" });
  return verdict;
}
