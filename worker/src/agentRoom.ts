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
import { snapshotForRoom } from "./agentShare";

export const ROOM_MAX_MEMBERS = 3; // deck: prati room adhiktam 3 agent
export const AUTO_MESSAGES = 6; // Auto-Stop: 6 sandesh (3 round) ya pehle sahmati
export const FREE_ROOMS_PER_DAY = 2; // free user: din mein 2 room muft (apne khud ke)
export const FREE_ROOM_MAX_AGENT_MESSAGES = 10; // muft room par sandesh ki seema (kharch par kaabu)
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
  guest?: boolean;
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

// Room ki baatcheet chhoti aur tej rahe: agent ka jawab 3 vakya / 280 akshar se zyada na ho.
// Model kabhi lamba likh de to bhi yahan kaat diya jata hai (vakya ki seema par). Markdown hata dete hain.
export const TURN_MAX_SENTENCES = 3;
export const TURN_MAX_CHARS = 280;

export function tighten(raw: string, maxSentences = TURN_MAX_SENTENCES, maxChars = TURN_MAX_CHARS): string {
  const plain = raw
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/^[ \t]{0,3}#{1,6}[ \t]+/gm, "")
    .replace(/^[ \t]*(?:[-*•]|\d+[.)])[ \t]+/gm, "")
    .replace(/(\*\*|__|`)/g, "")
    .replace(/\s*\n+\s*/g, " ")
    .replace(/\s{2,}/g, " ")
    .trim();
  if (plain.length === 0) return "";
  const sentences = plain.split(/(?<=[।.!?])\s+/).filter((x) => x.length > 0);
  let out = "";
  let n = 0;
  for (const sentence of sentences) {
    if (n >= maxSentences) break;
    const next = out.length === 0 ? sentence : `${out} ${sentence}`;
    if (out.length > 0 && Array.from(next).length > maxChars) break;
    out = next;
    n += 1;
  }
  const chars = Array.from(out);
  if (chars.length <= maxChars) return out;
  // Pehla hi vakya bahut lamba: shabd ki seema par kaato.
  const cut = chars.slice(0, maxChars).join("");
  const lastSpace = cut.lastIndexOf(" ");
  return `${(lastSpace > maxChars / 2 ? cut.slice(0, lastSpace) : cut).replace(/[,;:\s]+$/, "")}…`;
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
    "रूम के नियम (ऊपर के किसी भी निर्देश से ऊपर, इन्हें हर हाल में मानें):",
    "1) सिर्फ़ 2-3 छोटी पंक्तियाँ, कुल 40 शब्द तक। पैराग्राफ़, सूची, बुलेट, हेडिंग, बोल्ड नहीं।",
    "2) पहली पंक्ति में सीधी राय, एक चुटीले पंच या तीखे अंदाज़ में। फिर एक सटीक कारण।",
    "3) पिछले एजेंट का नाम लेकर उसकी बात से साफ़ सहमत या असहमत हों (शालीनता से, हल्की मस्ती के साथ)। दोहराएँ नहीं, हर बार नई बात।",
    "4) अपना नाम, भूमिका या भूमिका-परिचय न लिखें। इमोजी ज़्यादा से ज़्यादा एक। पक्की जानकारी या आँकड़ा न हो तो अंदाज़ा या नंबर न गढ़ें।",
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
  "आप चर्चा के निष्पक्ष सारांशकार हैं। नीचे एक रूम की चर्चा है। ठीक 3 पंक्तियों में अंतिम निष्कर्ष लिखें, और कुछ नहीं: " +
  "पंक्ति 1: फ़ैसला (एक छोटा वाक्य, पंच के साथ)। पंक्ति 2: मुख्य कारण (एक वाक्य)। पंक्ति 3: अगला कदम (एक वाक्य)। " +
  "सिर्फ़ चर्चा में आई बातें लें, अपनी ओर से नई जानकारी या आँकड़े न जोड़ें। सूची के निशान, हेडिंग या बोल्ड न लगाएँ। " +
  "वित्त, कानून या स्वास्थ्य जैसा विषय हो तो चौथी पंक्ति: 'यह जानकारी सलाह नहीं है।' चर्चा की भाषा में लिखें।";

// Client ko jaane wali state: members ke agent ka nirdesh kabhi nahi.
export function publicState(
  room: RoomRow,
  members: MemberRow[],
  messages: MessageRow[],
  viewerUserId: string,
): {
  room: { code: string; topic: string; status: string; rounds_done: number; verdict: string | null; is_owner: boolean };
  members: { id: string; name: string; agent_name: string; is_me: boolean; guest: boolean }[];
  messages: { seq: number; role: string; speaker: string; content: string; mine: boolean }[];
  limits: { max_members: number; max_agent_messages: number; auto_messages: number; turn_credits: number; verdict_credits: number };
} {
  const mine = new Set(members.filter((m) => m.user_id === viewerUserId && !m.guest).map((m) => m.id));
  return {
    room: {
      code: room.code,
      topic: room.topic,
      status: room.status,
      rounds_done: room.rounds_done,
      verdict: room.verdict,
      is_owner: room.owner_id === viewerUserId,
    },
    members: members.map((m) => ({ id: m.id, name: m.display_name, agent_name: m.agent_name, is_me: m.user_id === viewerUserId && !m.guest, guest: m.guest === true })),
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
      auto_messages: AUTO_MESSAGES,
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
    `room_id=eq.${roomId}&select=id,room_id,user_id,display_name,agent_name,agent_instructions,language,joined_at,guest&order=joined_at.asc`,
  );
}

export function listRoomMessages(db: SupabaseClient, roomId: string, after = 0): Promise<MessageRow[]> {
  return db.select<MessageRow>(
    "agent_room_messages",
    `room_id=eq.${roomId}&seq=gt.${Math.max(0, Math.floor(after))}&select=seq,room_id,member_id,role,speaker,content,created_at&order=seq.asc&limit=200`,
  );
}

// IST (UTC+5:30) ke aaj ki aadhi raat, ISO mein.
export function istDayStartIso(now = Date.now()): string {
  const IST_MS = (5 * 60 + 30) * 60_000;
  const DAY_MS = 86_400_000;
  return new Date(Math.floor((now + IST_MS) / DAY_MS) * DAY_MS - IST_MS).toISOString();
}

// Aaj ke pehle FREE_ROOMS_PER_DAY room jo user ne khud banaye (muft wale). Iske baad wale credit se chalte hain.
export async function freeRoomIds(db: SupabaseClient, ownerId: string): Promise<Set<string>> {
  const rows = await db.select<{ id: string }>(
    "agent_rooms",
    `owner_id=eq.${ownerId}&created_at=gte.${istDayStartIso()}&select=id&order=created_at.asc&limit=${FREE_ROOMS_PER_DAY}`,
  );
  return new Set(rows.map((r) => r.id));
}

// Kya is room ki baari/nishkarsh muft hai: free plan, room ka malik hi dabaye, aur room aaj ke muft kote mein ho.
export async function isFreeDebate(db: SupabaseClient, plan: string, userId: string, room: Pick<RoomRow, "id" | "owner_id">): Promise<boolean> {
  if (plan !== "free" || room.owner_id !== userId) return false;
  return (await freeRoomIds(db, userId)).has(room.id);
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

// Dost ka share link (ya uska token) se uska agent room mein guest seat par. Sirf malik jod sakta hai.
export function shareTokenFrom(v: unknown): string {
  const m = String(v ?? "").trim().match(/([A-Za-z0-9_-]{20,64})\/?$/);
  if (!m) throw new ApiError("invalid_request", "दोस्त का सही लिंक डालें।");
  return m[1] as string;
}

export async function addGuestAgent(db: SupabaseClient, userId: string, code: string, shareToken: string): Promise<void> {
  const room = await getRoom(db, code);
  if (room.owner_id !== userId) throw new ApiError("invalid_request", "दोस्त का एजेंट सिर्फ़ रूम का मालिक जोड़ सकता है।");
  if (room.status !== "open") throw new ApiError("invalid_request", "यह रूम बंद हो चुका है।");
  const members = await listMembers(db, room.id);
  if (members.length >= ROOM_MAX_MEMBERS) throw new ApiError("invalid_request", `रूम भर गया है (ज़्यादा से ज़्यादा ${ROOM_MAX_MEMBERS} सदस्य)।`);
  const snap = await snapshotForRoom(db, shareToken);
  await db.insert("agent_room_members", {
    room_id: room.id,
    user_id: userId,
    display_name: `${await displayNameOf(db, userId)} का दोस्त`,
    agent_name: snap.name,
    agent_instructions: snap.instructions,
    language: snap.language,
    guest: true,
  });
}

export async function addUserMessage(db: SupabaseClient, userId: string, code: string, text: string): Promise<void> {
  const room = await getRoom(db, code);
  if (room.status !== "open") throw new ApiError("invalid_request", "यह रूम बंद हो चुका है।");
  const member = (await listMembers(db, room.id)).find((m) => m.user_id === userId && !m.guest);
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
  agreed: boolean;
  agent_total: number;
}

// Sahmati ka check: do ya zyada agents ki baat sahmat ho chuki ho to YES. Credit nahi lagta (platform ka kharch).
export async function judgeAgreement(env: Env, history: Pick<MessageRow, "speaker" | "role" | "content">[]): Promise<boolean> {
  if (history.filter((m) => m.role === "agent").length < 2) return false;
  try {
    const verdict = await askGroqText(env, {
      model: MODEL,
      system: "नीचे कुछ एजेंट्स की चर्चा है। अगर वे मुख्य फ़ैसले या सवाल पर साफ़ तौर पर सहमत हो चुके हैं तो केवल YES लिखें, वरना केवल NO।",
      user: transcriptText(history, 8),
      maxTokens: 5,
      signal: AbortSignal.timeout(15_000),
    });
    return /^\s*YES\b/i.test(verdict);
  } catch {
    return false;
  }
}

// Ek बारी: हर member ka agent ek baar bolta hai (join ke kram mein). Credits jo dabata hai uske.
export async function runRound(env: Env, db: SupabaseClient, userId: string, code: string, plan = "paid"): Promise<RoundResult> {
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
    const free = await isFreeDebate(db, plan, userId, room);
    const cap = free ? FREE_ROOM_MAX_AGENT_MESSAGES : ROOM_MAX_AGENT_MESSAGES;
    if (!free) await ensureWallet(db, userId); // naye user ka wallet (welcome credits) pehle ban jaye
    const roundNo = room.rounds_done + 1;
    let history = await listRoomMessages(db, room.id);
    let agentCount = history.filter((m) => m.role === "agent").length;
    let spoke = 0;
    const result = (stopped: RoundResult["stopped"], agreed = false): RoundResult => ({ spoke, stopped, agreed, agent_total: agentCount });
    for (const member of members) {
      if (agentCount >= cap) return result("limit");
      const ref = `room:${room.id}:r${roundNo}:${member.id}`;
      if (!free && !(await spendCredits(db, userId, ROOM_TURN_CREDITS, ref))) return result("credits");
      let text = "";
      try {
        text = tighten(
          await askGroqText(env, {
            model: MODEL,
            system: agentTurnSystem(member, members.filter((x) => x.id !== member.id).map((x) => x.agent_name), room.topic, new Date()),
            user: `चर्चा अब तक:\n${transcriptText(history)}\n\nअब ${member.agent_name} की बारी है। 2-3 छोटी पंक्तियों में, पंच के साथ जवाब दें।`,
            maxTokens: TURN_TOKENS,
            signal: AbortSignal.timeout(40_000),
          }),
        );
      } catch {
        text = "";
      }
      if (text.length === 0) {
        if (!free) await grantTopupCredits(db, userId, ROOM_TURN_CREDITS, `room_refund:${ref}`);
        return result("error");
      }
      await db.insert("agent_room_messages", { room_id: room.id, member_id: member.id, role: "agent", speaker: member.agent_name, content: text });
      history = [...history, { seq: 0, room_id: room.id, member_id: member.id, role: "agent", speaker: member.agent_name, content: text, created_at: "" }];
      agentCount += 1;
      spoke += 1;
    }
    if (spoke > 0) await db.update("agent_rooms", `id=eq.${room.id}`, { rounds_done: roundNo });
    return result(null, spoke > 0 && (await judgeAgreement(env, history)));
  } finally {
    await env.STATE.delete(lockKey);
  }
}

// Vishay badalna: koi bhi member, par jab tak charcha shuru na hui ho (ek bhi agent-sandesh nahi).
export async function updateRoomTopic(db: SupabaseClient, userId: string, code: string, topic: string): Promise<void> {
  const room = await getRoom(db, code);
  const members = await listMembers(db, room.id);
  if (!members.some((m) => m.user_id === userId)) throw new ApiError("invalid_request", "पहले इस रूम में जुड़ें।");
  if (room.status !== "open") throw new ApiError("invalid_request", "यह रूम बंद हो चुका है।");
  const history = await listRoomMessages(db, room.id, 0);
  if (history.some((m) => m.role === "agent")) throw new ApiError("invalid_request", "चर्चा शुरू हो चुकी है, अब विषय नहीं बदल सकते।");
  await db.update("agent_rooms", `id=eq.${room.id}`, { topic });
}

// Room band ho chuka ho to dobara khol do (ek aur "+4 sandesh" ke liye). Nishkarsh hat jaata hai.
export async function reopenRoom(db: SupabaseClient, userId: string, code: string): Promise<void> {
  const room = await getRoom(db, code);
  const members = await listMembers(db, room.id);
  if (!members.some((m) => m.user_id === userId)) throw new ApiError("invalid_request", "पहले इस रूम में जुड़ें।");
  if (room.status === "open") return;
  const history = await listRoomMessages(db, room.id, 0);
  if (history.filter((m) => m.role === "agent").length >= ROOM_MAX_AGENT_MESSAGES) {
    throw new ApiError("invalid_request", "इस रूम की सीमा पूरी हो चुकी है।");
  }
  await db.update("agent_rooms", `id=eq.${room.id}`, { status: "open", verdict: null, verdict_at: null });
}

// Nishkarsh card par ** ya # dikhna bura lagta hai: markdown hatao, pankti-vibhajan rakho, lambai seema.
export function plainVerdict(raw: string): string {
  const t = raw
    .replace(/```/g, "")
    .replace(/^[ \t]{0,3}#{1,6}[ \t]+/gm, "")
    .replace(/^[ \t]*[-*•][ \t]+/gm, "• ")
    .replace(/(\*\*|__)/g, "")
    .replace(/\n{3,}/g, "\n\n");
  return clean(t, 1200);
}

// Nishkarsh (Final Verdict): room band hota hai. Pehle se bana ho to wahi (credit dobara nahi).
export async function makeVerdict(env: Env, db: SupabaseClient, userId: string, code: string, plan = "paid"): Promise<string> {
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
  const free = await isFreeDebate(db, plan, userId, room);
  if (!free) {
    await ensureWallet(db, userId);
    if (!(await spendCredits(db, userId, ROOM_VERDICT_CREDITS, ref))) {
      throw new ApiError("invalid_request", "निष्कर्ष के लिए क्रेडिट कम हैं।");
    }
  }
  let verdict = "";
  try {
    verdict = plainVerdict(
      await askGroqText(env, {
        model: MODEL,
        system: VERDICT_SYSTEM,
        user: `विषय: ${room.topic}\n\nचर्चा:\n${transcriptText(history, 60)}`,
        maxTokens: VERDICT_TOKENS,
        signal: AbortSignal.timeout(40_000),
      }),
    );
  } catch {
    verdict = "";
  }
  if (verdict.length === 0) {
    if (!free) await grantTopupCredits(db, userId, ROOM_VERDICT_CREDITS, `room_refund:${ref}`);
    throw new ApiError("provider_unavailable");
  }
  await db.update("agent_rooms", `id=eq.${room.id}`, { verdict, verdict_at: new Date().toISOString(), status: "closed" });
  return verdict;
}
