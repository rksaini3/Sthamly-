// Sthamly worker: agent share link. Link par agent ka SNAPSHOT (naam, nirdesh, bhasha, tools, starters).
// Apps, connections ya owner ki pehchaan kabhi nahi jaati. Accept karne wale ko alag COPY milti hai.
// Sab login ke saath (/api/user/...): koi public route nahi.

import type { SupabaseClient } from "./supabase";
import { ApiError } from "./errors";
import { newShareToken, isShareToken, isUuid } from "./share";
import {
  cleanAgentInstructions,
  cleanAgentName,
  COLUMNS as AGENT_COLUMNS,
  createCustomAgent,
  type CustomAgentRow,
} from "./customAgents";
import { cleanLanguage, cleanStarters, cleanTools, type AgentLanguage, type AgentTools } from "./customAgentDraft";
import type { Env } from "./env";
import { askGroqText } from "./providers/groq-text";
import { grantTopupCredits } from "./credits";

// Dost ka bheja agent pehli baar jodne par ek-baar ka chhota trial (live search / app action ke liye).
// Ref user ke hisaab se fixed hai, isliye ye ek user ko sirf ek baar milta hai.
export const AGENT_SHARE_TRIAL_CREDITS = 3;

// Spam se bachav (soft limit). Ek user roz zyada naye link nahi banata; ek link par ek minute mein zyada join nahi.
export const MAX_NEW_SHARE_LINKS_PER_DAY = 20;
export const MAX_ACCEPTS_PER_LINK_PER_MINUTE = 30;

const REMIX_MODEL = "openai/gpt-oss-120b";
export const REMIX_MAX_CHARS = 1500;

export interface AgentSnapshot {
  name: string;
  instructions: string;
  tools: AgentTools;
  language: AgentLanguage;
  starters: string[];
}

export type LiveAccess = "public" | "password" | "private";
const LIVE_ACCESS: readonly LiveAccess[] = ["public", "password", "private"];

export function cleanLiveAccess(value: unknown): LiveAccess {
  return typeof value === "string" && (LIVE_ACCESS as readonly string[]).includes(value) ? (value as LiveAccess) : "public";
}

const WRONG_PASSWORD = "पासवर्ड गलत है।";

interface ShareRow {
  id: string;
  user_id: string;
  agent_id: string;
  snapshot: AgentSnapshot;
  expires_at: string;
  revoked_at: string | null;
  accepted_count: number;
  live: boolean;
  access: LiveAccess;
  password_hash: string | null;
}

function toHex(bytes: Uint8Array): string {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

async function sha256Hex(text: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return toHex(new Uint8Array(digest));
}

// Password ka hash "salt$hash" ki shakal mein. Plain password kahin save nahi hota.
export async function hashSharePassword(password: string): Promise<string> {
  const salt = toHex(crypto.getRandomValues(new Uint8Array(16)));
  return `${salt}$${await sha256Hex(salt + password)}`;
}

export async function checkSharePassword(stored: string, password: string): Promise<boolean> {
  const [salt, hash] = stored.split("$");
  if (!salt || !hash) return false;
  return (await sha256Hex(salt + password)) === hash;
}

const GONE = "यह लिंक बंद है, पुराना है या मौजूद नहीं।";

// Agent row se snapshot: sirf ye 5 cheezein, apps nahi.
export function snapshotOf(agent: Pick<CustomAgentRow, "name" | "instructions" | "tools" | "language" | "starters">): AgentSnapshot {
  return {
    name: agent.name,
    instructions: agent.instructions,
    tools: agent.tools,
    language: agent.language,
    starters: agent.starters,
  };
}

// Snapshot ko dobara saaf karta hai (DB mein kuch gadbad ho to bhi copy saaf banegi).
export function cleanSnapshot(raw: unknown): AgentSnapshot {
  const s = (raw ?? {}) as Record<string, unknown>;
  return {
    name: cleanAgentName(s.name),
    instructions: cleanAgentInstructions(s.instructions),
    tools: cleanTools(s.tools),
    language: cleanLanguage(s.language),
    starters: cleanStarters(s.starters),
  };
}

export async function createAgentShare(
  db: SupabaseClient,
  userId: string,
  agent: CustomAgentRow,
  liveMode = false,
  options: { access: LiveAccess; password: string | null } = { access: "public", password: null },
): Promise<string> {
  // Jo link abhi chal raha hai (band nahi, expire nahi) wahi rehta hai: dost jo link le chuke hain woh na tootein.
  // Sirf snapshot naya hota hai (agent badla ho to). Copy aur live link alag-alag chalte hain.
  const now = Date.now();
  const mode = `live=is.${liveMode}`;
  const current = (
    await db.select<{ token: string; expires_at: string }>(
      "agent_shares",
      `user_id=eq.${userId}&agent_id=eq.${agent.id}&${mode}&revoked_at=is.null&select=token,expires_at`,
    )
  ).find((r) => new Date(r.expires_at).getTime() > now);
  if (current) {
    await db.update("agent_shares", `token=eq.${current.token}`, { snapshot: snapshotOf(agent) });
    return current.token;
  }
  // Koi chalu link nahi (ya expire ho gaya): naya link. Roz ki seema: spam se bachne ke liye.
  const since = new Date(now - 24 * 60 * 60 * 1000).toISOString();
  const today = await db.select<{ id: string }>(
    "agent_shares",
    `user_id=eq.${userId}&created_at=gte.${since}&select=id`,
  );
  if (today.length >= MAX_NEW_SHARE_LINKS_PER_DAY) {
    throw new ApiError("rate_limited", "आज के नए शेयर लिंक की सीमा पूरी हो गई। कल फिर कोशिश करें।");
  }
  await db.update("agent_shares", `user_id=eq.${userId}&agent_id=eq.${agent.id}&${mode}&revoked_at=is.null`, {
    revoked_at: new Date().toISOString(),
  });
  const token = newShareToken();
  await db.insert("agent_shares", {
    user_id: userId,
    agent_id: agent.id,
    token,
    snapshot: snapshotOf(agent),
    live: liveMode,
    access: options.access,
    password_hash: options.access === "password" && options.password ? await hashSharePassword(options.password) : null,
  });
  return token;
}

export interface LiveShareInfo {
  token: string;
  url: string;
  expires_at: string;
  member_count: number;
  access: LiveAccess;
}

// Live link usable hai ya nahi: band na ho aur expire na hua ho.
export function isLiveShareUsable(row: { revoked_at: string | null; expires_at: string }, now = Date.now()): boolean {
  return row.revoked_at === null && new Date(row.expires_at).getTime() > now;
}

// Owner ka chalu live link aur kitne log jude hain.
export async function getLiveAgentShare(db: SupabaseClient, userId: string, agentId: string): Promise<LiveShareInfo | null> {
  const rows = await db.select<{ id: string; token: string; expires_at: string; revoked_at: string | null; access: string }>(
    "agent_shares",
    `user_id=eq.${userId}&agent_id=eq.${agentId}&live=is.true&revoked_at=is.null&select=id,token,expires_at,revoked_at,access`,
  );
  const row = rows.find((r) => isLiveShareUsable(r));
  if (!row) return null;
  const members = await db.select<{ id: string }>("agent_share_members", `share_id=eq.${row.id}&select=id`);
  return {
    token: row.token,
    url: `/agent/${row.token}`,
    expires_at: row.expires_at,
    member_count: members.length,
    access: cleanLiveAccess(row.access),
  };
}

// Chalu live link ki pahunch badalna. Link wahi rehta hai (token nahi badalta), jude hue log bhi.
export async function setLiveAccess(
  db: SupabaseClient,
  userId: string,
  agentId: string,
  access: LiveAccess,
  password: string | null,
): Promise<void> {
  await db.update("agent_shares", `user_id=eq.${userId}&agent_id=eq.${agentId}&live=is.true&revoked_at=is.null`, {
    access,
    password_hash: access === "password" && password ? await hashSharePassword(password) : null,
  });
}

// Owner live link band karta hai: us agent ke sabhi live access turant band.
export async function revokeLiveAgentShare(db: SupabaseClient, userId: string, agentId: string): Promise<void> {
  await db.update("agent_shares", `user_id=eq.${userId}&agent_id=eq.${agentId}&live=is.true&revoked_at=is.null`, {
    revoked_at: new Date().toISOString(),
  });
}

// Chat ke liye: kya ye user owner ke live-shared agent ka member hai? Haan to owner ka agent (sirf zaroori column).
// Owner ki instructions/files ka istemaal sirf server par hota hai; user ko raw nirdesh nahi lautaate.
export async function loadLiveAgentForUser(db: SupabaseClient, userId: string, agentId: string): Promise<CustomAgentRow | null> {
  if (!isUuid(agentId)) return null;
  const shares = await db.select<{ id: string; expires_at: string; revoked_at: string | null }>(
    "agent_shares",
    `agent_id=eq.${agentId}&live=is.true&revoked_at=is.null&select=id,expires_at,revoked_at`,
  );
  const usable = shares.filter((s) => isLiveShareUsable(s));
  if (usable.length === 0) return null;
  const members = await db.select<{ share_id: string }>(
    "agent_share_members",
    `user_id=eq.${userId}&share_id=in.(${usable.map((s) => s.id).join(",")})&select=share_id&limit=1`,
  );
  if (members.length === 0) return null;
  const owner = await db.select<CustomAgentRow>("custom_agents", `id=eq.${agentId}&select=${AGENT_COLUMNS}&limit=1`);
  return owner[0] ?? null;
}

// User ki list mein dost ke live agents (sirf naam, bhasha, starters; nirdesh aur apps nahi).
export async function listLiveAgentsForUser(db: SupabaseClient, userId: string): Promise<CustomAgentRow[]> {
  const members = await db.select<{ share_id: string }>("agent_share_members", `user_id=eq.${userId}&select=share_id&limit=100`);
  if (members.length === 0) return [];
  const shares = await db.select<{ agent_id: string; expires_at: string; revoked_at: string | null }>(
    "agent_shares",
    `id=in.(${members.map((m) => m.share_id).join(",")})&live=is.true&revoked_at=is.null&select=agent_id,expires_at,revoked_at`,
  );
  const agentIds = [...new Set(shares.filter((s) => isLiveShareUsable(s)).map((s) => s.agent_id))];
  if (agentIds.length === 0) return [];
  const owners = await db.select<CustomAgentRow>(
    "custom_agents",
    `id=in.(${agentIds.join(",")})&select=${AGENT_COLUMNS}`,
  );
  return owners.map((o) => ({ ...o, instructions: "", apps: [] }));
}

// Live link par join: members mein ek hi baar jodta hai. Owner apne hi link par ho to kuch nahi.
async function isLiveMember(db: SupabaseClient, shareId: string, userId: string): Promise<boolean> {
  const rows = await db.select<{ id: string }>(
    "agent_share_members",
    `share_id=eq.${shareId}&user_id=eq.${userId}&select=id&limit=1`,
  );
  return rows.length > 0;
}

async function addLiveMember(db: SupabaseClient, shareId: string, userId: string): Promise<void> {
  const existing = await db.select<{ id: string }>(
    "agent_share_members",
    `share_id=eq.${shareId}&user_id=eq.${userId}&select=id&limit=1`,
  );
  if (existing.length === 0) await db.insert("agent_share_members", { share_id: shareId, user_id: userId });
}

async function readLiveShare(db: SupabaseClient, token: string): Promise<ShareRow> {
  if (!isShareToken(token)) throw new ApiError("invalid_request", GONE);
  const rows = await db.select<ShareRow>(
    "agent_shares",
    `token=eq.${token}&revoked_at=is.null&select=id,user_id,agent_id,snapshot,expires_at,revoked_at,accepted_count,live,access,password_hash`,
  );
  const row = rows[0];
  if (!row || new Date(row.expires_at).getTime() < Date.now()) throw new ApiError("invalid_request", GONE);
  return row;
}

// Dekhne ke liye: naam aur starters hi (nirdesh poore nahi), taaki accept se pehle pata chale kya hai.
// Room mein guest seat ke liye: naam, nirdesh aur bhasha (sirf snapshot se, kisi ka user data nahi).
export async function snapshotForRoom(db: SupabaseClient, token: string): Promise<{ name: string; instructions: string; language: AgentLanguage }> {
  const row = await readLiveShare(db, token);
  // Live link owner ke agent se chalta hai: uske nirdesh room ke mehmaano ko nahi dikhne chahiye.
  if (row.live) throw new ApiError("invalid_request", GONE);
  const snap = cleanSnapshot(row.snapshot);
  return { name: snap.name, instructions: snap.instructions, language: snap.language };
}

export async function previewAgentShare(
  db: SupabaseClient,
  token: string,
): Promise<{ name: string; starters: string[]; language: AgentLanguage; access: LiveAccess; needs_password: boolean; live: boolean }> {
  const row = await readLiveShare(db, token);
  const snap = cleanSnapshot(row.snapshot);
  const access = row.live ? cleanLiveAccess(row.access) : "public";
  return {
    name: snap.name,
    starters: snap.starters,
    language: snap.language,
    access,
    needs_password: access === "password",
    live: row.live,
  };
}

// Dost ke agent ko "remix" karo: naam aur bhumika wahi, nirdesh naye sire se, saaf aur professional shabdon mein.
// Model fail ho to asli nirdesh hi. Input sirf snapshot hai (kisi ka user data nahi).
export async function remixInstructions(env: Env, snap: AgentSnapshot): Promise<string> {
  if (!env.GROQ_API_KEY) return snap.instructions;
  try {
    const out = await askGroqText(env, {
      model: REMIX_MODEL,
      system:
        "आप एक AI एजेंट के निर्देश दोबारा लिखते हैं (remix)। एजेंट का नाम और मूल भूमिका वही रखें। " +
        "नए निर्देश साफ़, प्रोफ़ेशनल शब्दों में लिखें, उसी भाषा में जिसमें मूल है। " +
        "बिना अपना नाम लिखे, सीधे निर्देश दें। 150 शब्दों तक। कोई सूची या हेडिंग न लगाएँ।",
      user: `एजेंट का नाम: ${snap.name}\n\nमूल निर्देश:\n${snap.instructions}`,
      maxTokens: 400,
      signal: AbortSignal.timeout(20_000),
    });
    const text = out.trim().slice(0, REMIX_MAX_CHARS);
    return text.length > 0 ? text : snap.instructions;
  } catch {
    return snap.instructions;
  }
}

// Ek link par ek minute mein join ki seema (KV par minute-wise counter). KV ka count thoda dheela ho sakta hai,
// isliye ye soft limit hai. KV na chale to join nahi rokte.
async function assertAcceptRate(env: Env, token: string): Promise<void> {
  const minute = Math.floor(Date.now() / 60_000);
  const key = `agentshare:accept:${token}:${minute}`;
  try {
    const used = Number((await env.STATE.get(key)) ?? "0");
    if (used >= MAX_ACCEPTS_PER_LINK_PER_MINUTE) {
      throw new ApiError("rate_limited", "इस लिंक पर अभी बहुत लोग जुड़ रहे हैं। एक मिनट बाद फिर कोशिश करें।");
    }
    await env.STATE.put(key, String(used + 1), { expirationTtl: 120 });
  } catch (err) {
    if (err instanceof ApiError) throw err;
  }
}

export async function acceptAgentShare(
  env: Env,
  db: SupabaseClient,
  userId: string,
  plan: string,
  token: string,
  password: string | null = null,
): Promise<{ agent: CustomAgentRow | null; liveAgentId: string | null; trialCredits: number }> {
  const row = await readLiveShare(db, token);
  await assertAcceptRate(env, token);
  if (row.live) {
    // Live link: copy nahi banti. Dost owner ke agent ka member banta hai.
    if (row.user_id !== userId) {
      const already = await isLiveMember(db, row.id, userId);
      if (!already) {
        // Band link: naye log nahi judte. Jo pehle se judे hain unka access chalta hai.
        if (cleanLiveAccess(row.access) === "private") {
          throw new ApiError("invalid_request", "यह लिंक अभी बंद है। नए लोग इससे नहीं जुड़ सकते।");
        }
        if (cleanLiveAccess(row.access) === "password") {
          const ok = password !== null && row.password_hash !== null && (await checkSharePassword(row.password_hash, password));
          if (!ok) throw new ApiError("invalid_request", WRONG_PASSWORD);
        }
      }
      await addLiveMember(db, row.id, userId);
    }
    await db.update("agent_shares", `id=eq.${row.id}`, { accepted_count: row.accepted_count + 1 });
    const trialCredits = await grantAgentShareTrial(db, userId, row.user_id);
    return { agent: null, liveAgentId: row.agent_id, trialCredits };
  }
  const snap = cleanSnapshot(row.snapshot);
  const instructions = await remixInstructions(env, snap);
  // apps: [] — dost ke apps nahi jude; wo khud jode. Plan ki agent-seema createCustomAgent lagata hai.
  const agent = await createCustomAgent(db, userId, plan, snap.name, instructions, {
    tools: snap.tools,
    language: snap.language,
    starters: snap.starters,
    apps: [],
  });
  await db.update("agent_shares", `id=eq.${row.id}`, { accepted_count: row.accepted_count + 1 });
  const trialCredits = await grantAgentShareTrial(db, userId, row.user_id);
  return { agent, liveAgentId: null, trialCredits };
}

// Pehli baar ka trial. Apna hi link khud khole to nahi milta. Pehle se mila ho to nahi milta (credit ref dobara nahi ginta).
// Grant fail ho to accept nahi rukta, bas 0 lautata hai.
export async function grantAgentShareTrial(db: SupabaseClient, userId: string, senderId: string): Promise<number> {
  if (senderId === userId) return 0;
  const ref = `agent_share_trial:${userId}`;
  try {
    const prior = await db.select<{ id: string }>("credit_events", `ref=eq.${ref}&select=id&limit=1`);
    if (prior.length > 0) return 0;
    await grantTopupCredits(db, userId, AGENT_SHARE_TRIAL_CREDITS, ref);
    return AGENT_SHARE_TRIAL_CREDITS;
  } catch {
    return 0;
  }
}

// Login ke bina shared agent se guest chat: sirf public link. Password ya band link par login zaroori hai.
// Live link par owner ke agent ke abhi ke nirdesh lagte hain (snapshot purana ho sakta hai).
export async function guestSharedAgent(
  db: SupabaseClient,
  token: string,
): Promise<{ name: string; instructions: string; language: AgentLanguage }> {
  const row = await readLiveShare(db, token);
  const access = row.live ? cleanLiveAccess(row.access) : "public";
  if (access !== "public") throw new ApiError("unauthenticated", "इस एजेंट से चैट के लिए लॉग-इन करें।");
  if (!row.live) {
    const snap = cleanSnapshot(row.snapshot);
    return { name: snap.name, instructions: snap.instructions, language: snap.language };
  }
  const owners = await db.select<{ name: string; instructions: string; language: string }>(
    "custom_agents",
    `id=eq.${row.agent_id}&select=name,instructions,language&limit=1`,
  );
  const owner = owners[0];
  if (!owner) throw new ApiError("invalid_request", GONE);
  return {
    name: cleanAgentName(owner.name),
    instructions: cleanAgentInstructions(owner.instructions),
    language: cleanLanguage(owner.language),
  };
}
