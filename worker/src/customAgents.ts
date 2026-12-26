// Sthamly AI Worker — कस्टम एजेंट. एक एजेंट = नाम + निर्देश. Plan ke hisaab se sankhya:
// free aur plus (Basic) = 1, pro aur super = asimit. Routes (user.ts se): GET/POST /api/user/custom-agents,
// PATCH/DELETE /api/user/custom-agents/<id>.

import type { SupabaseClient } from "./supabase";
import { ApiError } from "./errors";
import { freshenYears, type AgentLanguage, type AgentTools } from "./customAgentDraft";
import { featuredFor, type Role } from "./composio/featured";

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
  apps: string[];
  created_at: string;
  updated_at: string;
}

export const CUSTOM_AGENT_APPS_MAX = 20;
const APP_SLUG_RE = /^[a-z0-9_]{1,64}$/;

// Agent ko allowed connected apps (Composio toolkit slugs). Khaali = koi app nahi.
export function cleanAgentApps(value: unknown): string[] {
  if (!Array.isArray(value)) throw new ApiError("invalid_request", "ऐप्स की सूची सही नहीं है।");
  if (value.length > CUSTOM_AGENT_APPS_MAX) {
    throw new ApiError("invalid_request", `एक एजेंट को ज़्यादा से ज़्यादा ${CUSTOM_AGENT_APPS_MAX} ऐप दे सकते हैं।`);
  }
  const out: string[] = [];
  for (const item of value) {
    if (typeof item !== "string" || !APP_SLUG_RE.test(item)) {
      throw new ApiError("invalid_request", "ऐप का नाम सही नहीं है।");
    }
    if (!out.includes(item)) out.push(item);
  }
  return out;
}

// Agent ke naam/nirdesh se shreni (role) pehchaan kar us shreni ke tay apps. Pehchan na ho to khaali (user khud chune).
const ROLE_HINTS: Array<{ role: Role; pattern: RegExp }> = [
  { role: "study", pattern: /student|स्टूडेंट|स्टूडेन्ट|छात्र|पढ़ाई|पढाई|study|exam|परीक्षा/i },
  { role: "seller", pattern: /seller|विक्रेता|amazon|flipkart|meesho|ऑनलाइन बिक्री/i },
  { role: "shop", pattern: /shop|दुकान|store|स्टोर|दुकानदार/i },
  { role: "creator", pattern: /creator|content|कंटेंट|youtube|यूट्यूब|instagram|इंस्टा/i },
  { role: "farmer", pattern: /farmer|किसान|खेती/i },
  { role: "legal", pattern: /legal|वकील|कानून|lawyer/i },
  { role: "govt", pattern: /govt|सरकारी|योजना|scheme/i },
  { role: "developer", pattern: /developer|coder|code|कोड|github|डेवलपर/i },
  { role: "research", pattern: /research|रिसर्च|शोध/i },
];

export function defaultAppsFor(name: string, instructions: string): string[] {
  const text = `${name} ${instructions}`;
  const hit = ROLE_HINTS.find((h) => h.pattern.test(text));
  return hit ? [...featuredFor(hit.role)] : [];
}

// Agent ke nirdesh chat ke system message mein (project nirdesh ki tarah, par agent ke liye saaf label).
export function withAgentInstructions<T extends { role: string; content: string }>(messages: T[], instructions: string): T[] {
  const text = instructions.trim();
  if (text.length === 0) return messages;
  const block = { role: "system", content: "इस एजेंट की भूमिका (हर जवाब में इसका पालन करें):\n" + text } as T;
  const at = messages.findIndex((m) => m.role === "system");
  if (at === -1) return [block, ...messages];
  return [...messages.slice(0, at + 1), block, ...messages.slice(at + 1)];
}

// Plan ke naam se kitne agent allowed hain. null = asimit. Shuruaati (free aur plus) user ko 2 agent free milte hain.
export const FREE_CUSTOM_AGENTS = 2;
export function customAgentLimit(plan: string): number | null {
  if (plan === "pro" || plan === "super") return null;
  return FREE_CUSTOM_AGENTS;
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

export const COLUMNS = "id,name,instructions,tools,language,starters,apps,created_at,updated_at";

export async function listCustomAgents(db: SupabaseClient, userId: string): Promise<CustomAgentRow[]> {
  const rows = await db.select<CustomAgentRow>(
    "custom_agents",
    `user_id=eq.${userId}&select=${COLUMNS}&order=created_at.asc`,
  );
  // Pehle se bane agents ke starters mein purana saal ho to aaj ka saal dikhao (DB nahi badalta).
  return rows.map((r) => ({ ...r, starters: Array.isArray(r.starters) ? r.starters.map((x) => freshenYears(x)) : r.starters }));
}

export async function createCustomAgent(
  db: SupabaseClient,
  userId: string,
  plan: string,
  name: string,
  instructions: string,
  setup: { tools: AgentTools; language: AgentLanguage; starters: string[]; apps: string[] },
): Promise<CustomAgentRow> {
  const limit = customAgentLimit(plan);
  if (limit !== null) {
    const existing = await listCustomAgents(db, userId);
    if (existing.length >= limit) {
      throw new ApiError(
        "invalid_request",
        `आपके प्लान में ${limit} कस्टम एजेंट मिलते हैं। और एजेंट के लिए Pro या Super प्लान लें।`,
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
    apps: setup.apps,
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
    apps?: string[];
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
  // Agent hatne par uske saare share aur live links bhi band ho jaate hain.
  await db.update("agent_shares", `agent_id=eq.${id}&user_id=eq.${userId}&revoked_at=is.null`, {
    revoked_at: new Date().toISOString(),
  });
  const rows = await db.delete<{ id: string }>("custom_agents", `id=eq.${id}&user_id=eq.${userId}&select=id`);
  return rows.length;
}
