// Sthamly AI Worker — कस्टम एजेंट. एक एजेंट = नाम + निर्देश. Plan ke hisaab se sankhya:
// free aur plus (Basic) = 1, pro aur super = asimit. Routes (user.ts se): GET/POST /api/user/custom-agents,
// PATCH/DELETE /api/user/custom-agents/<id>.

import type { SupabaseClient } from "./supabase";
import { ApiError } from "./errors";
import type { AgentLanguage, AgentTools } from "./customAgentDraft";

export const CUSTOM_AGENT_NAME_MAX = 60;
export const CUSTOM_AGENT_INSTRUCTIONS_MAX = 2000;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export interface CustomAgentRow {
  id: string;
  name: string;
  instructions: string;
  tools: AgentTools;
  language: AgentLanguage;
  starters: string[];
  created_at: string;
  updated_at: string;
}

// Plan ke naam se kitne agent allowed hain. null = asimit.
export function customAgentLimit(plan: string): number | null {
  if (plan === "pro" || plan === "super") return null;
  return 1;
}

export function isCustomAgentId(value: string): boolean {
  return UUID_RE.test(value);
}

export function cleanAgentName(value: unknown): string {
  if (typeof value !== "string") throw new ApiError("invalid_request", "एजेंट का नाम लिखें।");
  const name = value.replace(/[\u0000-\u001f]/g, " ").replace(/\s+/g, " ").trim();
  if (name.length === 0) throw new ApiError("invalid_request", "एजेंट का नाम लिखें।");
  if (Array.from(name).length > CUSTOM_AGENT_NAME_MAX) {
    throw new ApiError("invalid_request", `नाम ${CUSTOM_AGENT_NAME_MAX} अक्षर से ज़्यादा नहीं हो सकता।`);
  }
  return name;
}

export function cleanAgentInstructions(value: unknown): string {
  if (typeof value !== "string") throw new ApiError("invalid_request", "निर्देश टेक्स्ट में हों।");
  const text = value.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "").trim();
  if (Array.from(text).length > CUSTOM_AGENT_INSTRUCTIONS_MAX) {
    throw new ApiError("invalid_request", `निर्देश ${CUSTOM_AGENT_INSTRUCTIONS_MAX} अक्षर से ज़्यादा नहीं हो सकते।`);
  }
  return text;
}

const COLUMNS = "id,name,instructions,tools,language,starters,created_at,updated_at";

export async function listCustomAgents(db: SupabaseClient, userId: string): Promise<CustomAgentRow[]> {
  return db.select<CustomAgentRow>(
    "custom_agents",
    `user_id=eq.${userId}&select=${COLUMNS}&order=created_at.asc`,
  );
}

export async function createCustomAgent(
  db: SupabaseClient,
  userId: string,
  plan: string,
  name: string,
  instructions: string,
  setup: { tools: AgentTools; language: AgentLanguage; starters: string[] },
): Promise<CustomAgentRow> {
  const limit = customAgentLimit(plan);
  if (limit !== null) {
    const existing = await listCustomAgents(db, userId);
    if (existing.length >= limit) {
      throw new ApiError(
        "invalid_request",
        limit === 1
          ? "आपके प्लान में 1 कस्टम एजेंट मिलता है। और एजेंट के लिए Pro या Super प्लान लें।"
          : `आप ज़्यादा से ज़्यादा ${limit} कस्टम एजेंट बना सकते हैं।`,
      );
    }
  }
  const rows = await db.insert<CustomAgentRow>("custom_agents", {
    user_id: userId,
    name,
    instructions,
    tools: setup.tools,
    language: setup.language,
    starters: setup.starters,
  });
  const row = rows[0];
  if (!row) throw new ApiError("internal");
  return row;
}

export async function updateCustomAgent(
  db: SupabaseClient,
  userId: string,
  id: string,
  patch: {
    name?: string;
    instructions?: string;
    tools?: AgentTools;
    language?: AgentLanguage;
    starters?: string[];
  },
): Promise<CustomAgentRow> {
  const rows = await db.update<CustomAgentRow>(
    "custom_agents",
    `id=eq.${id}&user_id=eq.${userId}&select=${COLUMNS}`,
    { ...patch, updated_at: new Date().toISOString() },
  );
  const row = rows[0];
  if (!row) throw new ApiError("invalid_request", "यह एजेंट नहीं मिला।");
  return row;
}

export async function deleteCustomAgent(db: SupabaseClient, userId: string, id: string): Promise<number> {
  const rows = await db.delete<{ id: string }>("custom_agents", `id=eq.${id}&user_id=eq.${userId}&select=id`);
  return rows.length;
}
