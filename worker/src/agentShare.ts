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
  // Ek agent ka ek hi active link: purana band, naya snapshot.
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

export async function acceptAgentShare(
  db: SupabaseClient,
  userId: string,
  plan: string,
  token: string,
): Promise<CustomAgentRow> {
  const row = await readLiveShare(db, token);
  const snap = cleanSnapshot(row.snapshot);
  // apps: [] — dost ke apps nahi jude; wo khud jode. Plan ki agent-seema createCustomAgent lagata hai.
  const agent = await createCustomAgent(db, userId, plan, snap.name, snap.instructions, {
    tools: snap.tools,
    language: snap.language,
    starters: snap.starters,
    apps: [],
  });
  await db.update("agent_shares", `id=eq.${row.id}`, { accepted_count: row.accepted_count + 1 });
  return agent;
}
