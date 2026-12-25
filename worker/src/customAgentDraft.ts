// Sthamly AI Worker: कस्टम एजेंट का नाम देने पर instructions, टूल, भाषा और 3 starter prompts अपने-आप बनते हैं.
// Ek structured JSON call (Groq). Fail hone par naam-based default template chalta hai, taaki user khaali na rahe.
import type { Env } from "./env";
import { askGroqText } from "./providers/groq-text";

// "auto": jawab har sawal ki apni bhasha mein. Baaki teen: agent hamesha wahi bhasha bolega.
export type AgentLanguage = "auto" | "hi" | "hinglish" | "en";

export function isAgentLanguage(v: unknown): v is AgentLanguage {
  return v === "auto" || v === "hi" || v === "hinglish" || v === "en";
}

export interface AgentTools {
  web_search: boolean;
  citations: boolean;
  style_check: boolean;
  code_format: boolean;
}

export interface AgentDraft {
  instructions: string;
  tools: AgentTools;
  language: AgentLanguage;
  starters: string[];
}

const DRAFT_MODEL = "openai/gpt-oss-120b";
const DRAFT_MAX_TOKENS = 900;
const INSTRUCTIONS_MAX = 2000;

const DRAFT_SYSTEM = `आप Sthamly के लिए AI एजेंट का सेटअप बनाते हैं। सिर्फ़ वैध JSON लौटाएँ, कोई और टेक्स्ट नहीं। स्कीमा:
{"instructions": "एजेंट का रोल, काम करने का तरीका, स्टेप-बाय-स्टेप फ़ॉर्मेट और क्या नहीं करना है (हिंदी में, 150-300 शब्द)",
 "tools": {"web_search": bool, "citations": bool, "style_check": bool, "code_format": bool},
 "language": "auto" | "hi" | "hinglish" | "en",
 "starters": ["सवाल 1", "सवाल 2", "सवाल 3"]}
नियम: नाम से इरादा समझें। Research हो तो web_search और citations true। Writer/लेखन हो तो style_check true। Developer/कोड हो तो code_format true। starters छोटे, असली उदाहरण सवाल हों। अगर starters में साल या तारीख आए तो उपयोगकर्ता संदेश में दी गई आज की तारीख का साल ही लिखें; पुराना साल कभी नहीं।`;

// Purane saal (jaise 2024) ko aaj ke saal se badalta hai, taaki starters purane na dikhein.
export function freshenYears(text: string, now: Date = new Date()): string {
  const year = Number(new Intl.DateTimeFormat("en-IN", { timeZone: "Asia/Kolkata", year: "numeric" }).format(now));
  return text.replace(/\b(20[12]\d)\b/g, (m) => (Number(m) < year ? String(year) : m));
}

export function defaultDraft(name: string): AgentDraft {
  return {
    instructions: `आप "${name}" एजेंट हैं। उपयोगकर्ता के सवालों का सीधा, साफ़ और सही जवाब दें। जवाब सरल भाषा में और ज़रूरत पड़ने पर चरण-दर-चरण दें। जो जानकारी पक्की न हो, उसे साफ़ बताएँ, अंदाज़ा न लगाएँ।`,
    tools: { web_search: false, citations: false, style_check: false, code_format: false },
    language: "hi",
    starters: [`${name} के बारे में मेरी मदद करो`, "इसे आसान भाषा में समझाओ", "इसके लिए 5 सुझाव दो"],
  };
}

function clampStr(v: unknown, max: number): string | null {
  if (typeof v !== "string") return null;
  const t = v.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "").trim();
  return t.length > 0 ? Array.from(t).slice(0, max).join("") : null;
}

export function parseDraft(raw: string, name: string): AgentDraft {
  const fallback = defaultDraft(name);
  const start = raw.indexOf("{");
  const end = raw.lastIndexOf("}");
  if (start < 0 || end <= start) return fallback;
  let obj: Record<string, unknown>;
  try {
    obj = JSON.parse(raw.slice(start, end + 1)) as Record<string, unknown>;
  } catch {
    return fallback;
  }
  const instructions = clampStr(obj.instructions, INSTRUCTIONS_MAX) ?? fallback.instructions;
  const t = (obj.tools ?? {}) as Record<string, unknown>;
  const tools: AgentTools = {
    web_search: t.web_search === true,
    citations: t.citations === true,
    style_check: t.style_check === true,
    code_format: t.code_format === true,
  };
  const lang = obj.language;
  const language: AgentLanguage = isAgentLanguage(lang) ? lang : "hi";
  const starters = Array.isArray(obj.starters)
    ? obj.starters.map((s) => clampStr(s, 120)).filter((s): s is string => s !== null).slice(0, 3)
    : [];
  return {
    instructions,
    tools,
    language,
    starters: (starters.length === 3 ? starters : fallback.starters).map((x) => freshenYears(x)),
  };
}

export async function draftCustomAgent(env: Env, name: string): Promise<AgentDraft> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 20_000);
  try {
    const raw = await askGroqText(env, {
      model: DRAFT_MODEL,
      system: DRAFT_SYSTEM,
      user: `आज की तारीख: ${new Intl.DateTimeFormat("en-IN", { timeZone: "Asia/Kolkata", day: "numeric", month: "long", year: "numeric" }).format(new Date())}\nएजेंट का नाम: ${name}`,
      maxTokens: DRAFT_MAX_TOKENS,
      signal: controller.signal,
    });
    return parseDraft(raw, name);
  } catch {
    return defaultDraft(name);
  } finally {
    clearTimeout(timer);
  }
}

// Client se aaye setup ko saaf karna (user ne khud badla ho to bhi bharosa nahi).
export function cleanTools(v: unknown): AgentTools {
  const t = (v ?? {}) as Record<string, unknown>;
  return {
    web_search: t.web_search === true,
    citations: t.citations === true,
    style_check: t.style_check === true,
    code_format: t.code_format === true,
  };
}

export function cleanLanguage(v: unknown): AgentLanguage {
  return isAgentLanguage(v) ? v : "hi";
}

export function cleanStarters(v: unknown): string[] {
  if (!Array.isArray(v)) return [];
  return v.map((s) => clampStr(s, 120)).filter((s): s is string => s !== null).slice(0, 3);
}
