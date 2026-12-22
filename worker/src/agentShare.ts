// Sthamly worker: agent share link. Link par agent ka SNAPSHOT (naam, nirdesh, bhasha, tools, starters).
// Apps, connections ya owner ki pehchaan kabhi nahi jaati. Accept karne wale ko alag COPY milti hai.
// Sab login ke saath (/api/user/...): koi public route nahi.

import type { SupabaseClient } from "./supabase";
import { ApiError } from "./errors";
import { newShareToken, isShareToken } from "./share";
import {
  cleanAgentInstructions,
  cleanAgentName,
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

interface ShareRow {
  id: string;
  user_id: string;
  agent_id: string;
  snapshot: AgentSnapshot;
  expires_at: string;
  revoked_at: string | null;
  accepted_count: number;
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
): Promise<string> {
  // Jo link abhi chal raha hai (band nahi, expire nahi) wahi rehta hai: dost jo link le chuke hain woh na tootein.
  // Sirf snapshot naya hota hai (agent badla ho to).
  const now = Date.now();
  const live = (
    await db.select<{ token: string; expires_at: string }>(
      "agent_shares",
      `user_id=eq.${userId}&agent_id=eq.${agent.id}&revoked_at=is.null&select=token,expires_at`,
    )
  ).find((r) => new Date(r.expires_at).getTime() > now);
  if (live) {
    await db.update("agent_shares", `token=eq.${live.token}`, { snapshot: snapshotOf(agent) });
    return live.token;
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
  await db.update("agent_shares", `user_id=eq.${userId}&agent_id=eq.${agent.id}&revoked_at=is.null`, {
    revoked_at: new Date().toISOString(),
  });
  const token = newShareToken();
  await db.insert("agent_shares", {
    user_id: userId,
    agent_id: agent.id,
    token,
    snapshot: snapshotOf(agent),
  });
  return token;
}

async function readLiveShare(db: SupabaseClient, token: string): Promise<ShareRow> {
  if (!isShareToken(token)) throw new ApiError("invalid_request", GONE);
  const rows = await db.select<ShareRow>(
    "agent_shares",
    `token=eq.${token}&revoked_at=is.null&select=id,user_id,agent_id,snapshot,expires_at,revoked_at,accepted_count`,
  );
  const row = rows[0];
  if (!row || new Date(row.expires_at).getTime() < Date.now()) throw new ApiError("invalid_request", GONE);
  return row;
}

// Dekhne ke liye: naam aur starters hi (nirdesh poore nahi), taaki accept se pehle pata chale kya hai.
// Room mein guest seat ke liye: naam, nirdesh aur bhasha (sirf snapshot se, kisi ka user data nahi).
export async function snapshotForRoom(db: SupabaseClient, token: string): Promise<{ name: string; instructions: string; language: AgentLanguage }> {
  const row = await readLiveShare(db, token);
  const snap = cleanSnapshot(row.snapshot);
  return { name: snap.name, instructions: snap.instructions, language: snap.language };
}

export async function previewAgentShare(
  db: SupabaseClient,
  token: string,
): Promise<{ name: string; starters: string[]; language: AgentLanguage }> {
  const row = await readLiveShare(db, token);
  const snap = cleanSnapshot(row.snapshot);
  return { name: snap.name, starters: snap.starters, language: snap.language };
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
): Promise<{ agent: CustomAgentRow; trialCredits: number }> {
  const row = await readLiveShare(db, token);
  await assertAcceptRate(env, token);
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
  return { agent, trialCredits };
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
