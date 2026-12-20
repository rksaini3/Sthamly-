// Sthamly worker: connected app ke tools ko chat mein model ke saath chalana (MCP jaisa, generic).
// Read tool seedha chalta hai. Write tool (bhejna, banana, badalna, hatana) pehle user ki pushti maangta hai.
// Har call user_id ke saath hota hai, taaki account ek user se doosre tak na jaaye.

import { COMPOSIO_BASE } from "./client";

const TIMEOUT_MS = 10000;
export const APP_CREDITS = 5;
export const MAX_TOOLS = 24;
export const MAX_TOOLKITS = 3;
const PENDING_TTL_S = 600;

const READ_VERB = /_(GET|LIST|FETCH|SEARCH|FIND|READ|CHECK|VIEW|RETRIEVE|DOWNLOAD|COUNT|QUERY|LOOKUP)(_|$)/;

export interface AppTool {
  slug: string;
  description: string;
  parameters: Record<string, unknown>;
  write: boolean;
}

// Tool write hai ya read. Pehchan na ho to write maante hain (surakshit side).
export function isWriteTool(slug: string): boolean {
  return !READ_VERB.test(`_${slug.toUpperCase()}_`);
}

// Composio se ek toolkit ke tools. Galat shape wale tools chhod dete hain.
export async function fetchToolkitTools(
  toolkit: string,
  apiKey: string,
  fetchImpl: typeof fetch = fetch,
): Promise<AppTool[]> {
  const qs = new URLSearchParams({ toolkit_slug: toolkit, limit: "30" });
  let res: Response;
  try {
    res = await fetchImpl(`${COMPOSIO_BASE}/tools?${qs.toString()}`, {
      headers: { "x-api-key": apiKey },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch {
    return [];
  }
  if (!res.ok) return [];
  const body = (await res.json().catch(() => null)) as { items?: unknown } | null;
  if (!body || !Array.isArray(body.items)) return [];

  const out: AppTool[] = [];
  for (const raw of body.items) {
    if (typeof raw !== "object" || raw === null) continue;
    // Docs mein input_parameters hai; MCP mein input_schema dikhta hai. Dono maante hain.
    const t = raw as { slug?: unknown; description?: unknown; input_parameters?: unknown; input_schema?: unknown };
    if (typeof t.slug !== "string" || !/^[A-Z0-9_]{3,80}$/.test(t.slug)) continue;
    const schema = t.input_parameters ?? t.input_schema;
    const params =
      typeof schema === "object" && schema !== null
        ? (schema as Record<string, unknown>)
        : { type: "object", properties: {} };
    out.push({
      slug: t.slug,
      description: typeof t.description === "string" ? t.description.slice(0, 300) : "",
      parameters: params,
      write: isWriteTool(t.slug),
    });
  }
  return out;
}

// Model ko dene ka format (OpenAI jaisa function list).
export function toFunctionDefs(tools: AppTool[]): unknown[] {
  return tools.slice(0, MAX_TOOLS).map((t) => ({
    type: "function",
    function: { name: t.slug, description: t.description || t.slug, parameters: t.parameters },
  }));
}

// Chat message app ka kaam hai ya nahi: connected app ka naam ya kaam wale shabd.
// Chhote naam bhi pakde jaayen: "calendar" = googlecalendar, "sheets" = googlesheets, etc.
export const TOOLKIT_ALIASES: Record<string, string[]> = {
  googlecalendar: ["calendar", "calender", "calandar", "कैलेंडर", "कैलेन्डर", "meeting", "मीटिंग"],
  gmail: ["gmail", "जीमेल", "email", "ईमेल", "mail", "मेल", "inbox", "इनबॉक्स"],
  googlesheets: ["sheets", "sheet", "sheats", "शीट", "स्प्रेडशीट", "spreadsheet"],
  googledrive: ["drive", "ड्राइव", "file", "फाइल"],
  googledocs: ["docs", "doc", "डॉक्स"],
  notion: ["notion", "नोशन", "page", "पेज"],
  github: ["github", "गिटहब", "repo", "issue"],
};

const ACTION_HINT =
  /(jod\s*(lo|do|de|ein|o|na)|connect|कनेक्ट|भेज|बना|ढूंढ|ढूँढ|खोज|दिखा|पढ़|लिख|जोड़|हटा|बदल|बुक|dikhao|dikha|dikhaao|dhundo|dhoondo|khojo|bhejo|bhej|banao|banado|padho|likho|jodo|hatao|badlo|book|send|create|make|find|search|show|list|read|add|update|delete|remove|fetch|check|reply|share|सेट|set|याद दिला|reminder|remind|इवेंट|event|शेड्यूल|sh?edul|schedule)/i;

// Chhote sandesh mein kaam wala shabd hai (bhejo, dikhao, connect...)?
export function hasActionHint(message: string): boolean {
  return message.length <= HINT_MAX_CHARS && ACTION_HINT.test(message);
}

// Message kisi connected app ko naam ya alias se maanta hai?
export function mentionedToolkits(message: string, toolkits: string[]): string[] {
  const lower = message.toLowerCase();
  return toolkits.filter((k) => {
    if (lower.includes(k) || lower.includes(k.replace(/_/g, " "))) return true;
    return (TOOLKIT_ALIASES[k] ?? []).some((a) => lower.includes(a.toLowerCase()));
  });
}

// Lamba text (notes, article paste) mein "बना", "add", "set" jaise shabd apne-aap mil jaate hain.
// Isliye sirf chhote sandesh par shabd se pehchan; lambe par tabhi jab user ne app ka naam liya ho.
const HINT_MAX_CHARS = 280;

export function looksLikeAppTask(message: string, toolkits: string[]): boolean {
  if (mentionedToolkits(message, toolkits).length > 0) return true;
  if (message.length > HINT_MAX_CHARS) return false;
  return ACTION_HINT.test(message);
}

// Pending action (write tool ka draft). Ek hi baar use hota hai, owner check ke saath.
export interface PendingAppAction {
  userId: string;
  tool: string;
  arguments: Record<string, unknown>;
}

export function validAppArgs(args: unknown): Record<string, unknown> | null {
  if (typeof args !== "object" || args === null || Array.isArray(args)) return null;
  const s = JSON.stringify(args);
  return s.length <= 8000 ? (args as Record<string, unknown>) : null;
}

export async function storeAppAction(kv: KVNamespace, action: PendingAppAction): Promise<string> {
  const id = crypto.randomUUID();
  await kv.put(`app_pending:${id}`, JSON.stringify(action), { expirationTtl: PENDING_TTL_S });
  return id;
}

export async function takeAppAction(kv: KVNamespace, id: string, userId: string): Promise<PendingAppAction | null> {
  const key = `app_pending:${id}`;
  const raw = await kv.get(key);
  if (!raw) return null;
  await kv.delete(key);
  try {
    const parsed = JSON.parse(raw) as PendingAppAction;
    return parsed.userId === userId ? parsed : null;
  } catch {
    return null;
  }
}

// "Gmail jud gaya hai ki nahi?": app chalana nahi, sirf jude hone ki jaankari chahiye.
// Isme model ko nahi bulate: jude apps ki asli list se seedha jawab dete hain.
const STATUS_ASK =
  /(jud\s*(gya|gaya|gyi|gayi|chuka|chuke|ya|e)\b|juda\b|jude\b|जुड़\s*(गया|गयी|गए|चुका|चुके)|जुड़ा|जुड़े|जुडा|connected|connect\s*(ho\s*(gya|gaya|gyi|gayi)|hai|hua|h)\b|कनेक्ट\s*(हो|है|हुआ))/i;
const DO_CONNECT = /(jod\s*(lo|do|de|o)\b|jodo|jod\s*kar|जोड़\s*(दो|दे|ो)|कर\s*दो|\bkaro\b|\bkro\b|connect\s*(karo|kro|kar\b|krdo|kardo))/i;

export function isConnectionStatusAsk(message: string): boolean {
  return message.length <= 200 && STATUS_ASK.test(message) && !DO_CONNECT.test(message);
}

const APP_TITLES: Record<string, string> = {
  gmail: "Gmail",
  googlecalendar: "Google Calendar",
  googlesheets: "Google Sheets",
  googledrive: "Google Drive",
  googledocs: "Google Docs",
  notion: "Notion",
  github: "GitHub",
};

function appTitle(slug: string): string {
  return APP_TITLES[slug] ?? slug.replace(/_/g, " ");
}

// asked = message mein jin apps ka naam hai (khaali ho to sabhi jude apps dikhate hain).
export function connectionStatusText(asked: string[], connected: string[], lang: "hi" | "en"): string {
  const hi = lang !== "en";
  if (asked.length === 0) {
    if (connected.length === 0) {
      return hi
        ? "अभी कोई ऐप जुड़ा नहीं है। \"हमारे ऐप्स\" पेज से ऐप जोड़ें।"
        : "No app is connected yet. Add one from the Apps page.";
    }
    const names = connected.map(appTitle).join(", ");
    return hi ? `ये ऐप जुड़े हुए हैं: ${names}।` : `Connected apps: ${names}.`;
  }
  const lines = asked.map((slug) => {
    const ok = connected.includes(slug);
    return hi
      ? `${ok ? "✅" : "❌"} ${appTitle(slug)}: ${ok ? "जुड़ा हुआ है" : "जुड़ा नहीं है"}`
      : `${ok ? "✅" : "❌"} ${appTitle(slug)}: ${ok ? "connected" : "not connected"}`;
  });
  const missing = asked.some((s) => !connected.includes(s));
  const tail = missing
    ? hi
      ? "\nजो जुड़ा नहीं है उसे \"हमारे ऐप्स\" पेज से जोड़ें।"
      : "\nConnect the missing ones from the Apps page."
    : hi
      ? "\nआप इनसे काम करवा सकते हैं।"
      : "\nYou can use them now.";
  return lines.join("\n") + tail;
}
