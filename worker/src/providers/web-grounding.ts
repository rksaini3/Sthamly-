// Sthamly AI Worker: live jaankari (train, hotel, kiraya, khabar, mausam) ke liye Tavily Search API.
// Tavily ka free tier bina credit card ke, har mahine kuch sau/hazaar searches. Key header mein jaati hai (URL mein nahi).
// Raw provider response, error body aur key kabhi bahar nahi jaate. Koi bhi galti ho to null: chat bina live data ke chalti hai.

import type { Env } from "../env";
import { sanitizeUntrusted, UNTRUSTED_RULE, wrapUntrusted } from "../untrusted";
import type { ChatMessage } from "./types";

const TAVILY_URL = "https://api.tavily.com/search";
const TIMEOUT_MS = 15_000;
const MAX_RESULTS = 5;
const MAX_TEXT_CHARS = 3_000;
const MAX_SOURCES = 5;

export interface LiveSource {
  title: string;
  url: string;
}

// Har nateeje ka ansh: model ko aankde yahin se nikalne hain.
export interface LiveResult {
  title: string;
  url: string;
  snippet: string;
}

export interface LiveAnswer {
  text: string;
  sources: LiveSource[];
  results: LiveResult[];
}

// basic: sasta, saadha. advanced: zyada content, bhav/aankde ke liye (user ne 🔍 chuna ho).
export type SearchDepth = "basic" | "advanced";

// Ye sawal taaza jaankari maangta hai ya nahi. Galat positive ka nuksaan sirf thoda extra time hai.
const LIVE_PATTERN =
  /ट्रेन|train|रेल|टिकट|ticket|pnr|होटल|hotel|किराया|किराए|fare|flight|फ्लाइट|फ़्लाइट|मौसम|weather|ख़बर|खबर|\bnews\b|\bscore\b|स्कोर|भाव|कीमत|कितने का|\bprice\b|\brate\b|आज का|आज की|आज के|aaj ka|aaj ki|kal subah|कल सुबह|\blive\b|लाइव|\blatest\b|ताज़ा|ताजा|सोना|सोने|चांदी|चाँदी|gold|silver|मंडी|मंडी भाव|योजना|योजन|yojana|yojna|yojnaa|yona|yonaa|kamal|कमल|\bcm\b|सीएम|मुख्यमंत्री|scheme|सरकारी|सरकार|sarkari|sarkar|government|govt|पात्रता|eligibility|आवेदन|apply|अपडेट|update|नई |नया|नयी|नियम|\b20[2-3]\d\b|अभी|abhi|ab ka|ताज़ा|2026/i;

export function needsLiveInfo(message: string): boolean {
  return LIVE_PATTERN.test(message);
}

// Bharat ki aaj ki tareekh (YYYY-MM-DD), IST ke hisaab se.
export function todayIst(now: number = Date.now()): string {
  return new Date(now + 5.5 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function safeHttpUrl(value: unknown): string | null {
  if (typeof value !== "string") return null;
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:" ? url.toString() : null;
  } catch {
    return null;
  }
}

// Tavily jawab: { answer, results: [{ title, url, content }] }. Shape na mile to null.
export function parseTavilyAnswer(body: unknown): LiveAnswer | null {
  if (!isRecord(body)) return null;

  const sources: LiveSource[] = [];
  const found: LiveResult[] = [];
  const seen = new Set<string>();
  const snippets: string[] = [];

  const items = Array.isArray(body.results) ? body.results : [];
  for (const item of items) {
    if (!isRecord(item)) continue;
    const url = safeHttpUrl(item.url);
    if (url === null || seen.has(url) || sources.length >= MAX_SOURCES) continue;
    seen.add(url);
    const title = typeof item.title === "string" && item.title.trim() !== "" ? item.title.trim() : url;
    sources.push({ title: title.slice(0, 160), url });
    const snippet = typeof item.content === "string" ? item.content.trim().slice(0, 600) : "";
    if (snippet !== "") snippets.push(snippet);
    found.push({ title: title.slice(0, 160), url, snippet });
  }

  // Tavily ka seedha jawab (answer) pehle. Na ho to results ke snippets se.
  const answer = typeof body.answer === "string" ? body.answer.trim() : "";
  const text = answer !== "" ? answer : snippets.join("\n\n").trim();
  if (text === "") return null;
  return { text: text.slice(0, MAX_TEXT_CHARS), sources, results: found };
}

// Kuch yojanaon ka rajya message mein nahi hota (jaise "kamal yojana"). Tab search ko sahi rajya dete hain,
// taaki MP ya kisi aur rajya ki yojana na aaye. Naya rajya jodne ke liye yahin ek line.
const SCHEME_STATE_HINTS: Array<{ match: RegExp; hint: string }> = [
  { match: /कमल|kamal/i, hint: "उत्तर प्रदेश" },
];

export function searchQueryFor(message: string, day: string): string {
  const hints = SCHEME_STATE_HINTS.filter((h) => h.match.test(message)).map((h) => h.hint);
  const place = hints.length > 0 ? `${hints.join(", ")}, India` : "India";
  return `${message} (aaj ${day}, ${place})`;
}

// Tavily se taaza jaankari. Key na ho, network fail ho ya jawab khaali ho, to null.
export async function fetchLiveAnswer(
  env: Env,
  message: string,
  signal: AbortSignal,
  depth: SearchDepth = "basic",
): Promise<LiveAnswer | null> {
  // Key na ho to chup-chaap null nahi: log mein dikhe ki search kyun nahi chali.
  if (!env.TAVILY_API_KEY) {
    console.error(JSON.stringify({ event: "live_search_skipped", provider: "tavily", reason: "no_key" }));
    return null;
  }

  let res: Response;
  try {
    res = await fetch(TAVILY_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${env.TAVILY_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        // Aaj ki tareekh query mein: purane nataije kam aayein.
        query: searchQueryFor(message, todayIst()),
        search_depth: depth,
        include_answer: true,
        max_results: depth === "advanced" ? MAX_RESULTS + 1 : MAX_RESULTS,
      }),
      signal: AbortSignal.any([signal, AbortSignal.timeout(TIMEOUT_MS)]),
    });
  } catch (err) {
    // Timeout (15 sec) aur network galti alag dikhein, taaki log se pata chale.
    const reason = err instanceof Error && err.name === "TimeoutError" ? "timeout" : "network";
    console.error(JSON.stringify({ event: "live_search_failed", provider: "tavily", reason }));
    return null;
  }

  if (!res.ok) {
    console.error(JSON.stringify({ event: "live_search_failed", provider: "tavily", status: res.status }));
    await res.body?.cancel().catch(() => undefined);
    return null;
  }

  let body: unknown;
  try {
    body = await res.json();
  } catch {
    console.error(JSON.stringify({ event: "live_search_failed", provider: "tavily", reason: "bad_json" }));
    return null;
  }

  const answer = parseTavilyAnswer(body);
  if (answer === null) {
    console.error(JSON.stringify({ event: "live_search_failed", provider: "tavily", reason: "empty" }));
  }
  return answer;
}

// Chat ke messages mein live jaankari ko system note ke roop mein, aakhri user sawal se pehle, jodta hai.
function domainOf(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

// strict = user ne 🔍 chuna hai: model ko nateeje ke snippets dene hain, aur saaf jawab (table, tareekh, स्रोत) maangna hai.
export function withLiveContext(messages: ChatMessage[], live: LiveAnswer, strict = false): ChatMessage[] {
  if (messages.length === 0) return messages;
  const last = messages.length - 1;

  if (strict) {
    // Web ki cheezein untrusted hain: sanitize karke dibbe mein band, aur saath mein rule.
    const items = live.results
      .map((r, i) => {
        const title = sanitizeUntrusted(r.title, 160);
        const snippet = sanitizeUntrusted(r.snippet, 600);
        return `${i + 1}. ${title} (${domainOf(r.url)})\n${snippet}\n${r.url}`;
      })
      .join("\n\n");
    const summary = sanitizeUntrusted(live.text, MAX_TEXT_CHARS);
    const note =
      `आज की तारीख ${todayIst()} है (भारत का समय)। नीचे वेब खोज के नतीजे हैं:\n\n` +
      wrapUntrusted("web_search", items) +
      "\n\n" +
      (summary !== "" ? `${wrapUntrusted("web_summary", summary)}\n\n` : "") +
      UNTRUSTED_RULE +
      "\n\n" +
      "इन नतीजों से जवाब बनाओ। ढांचा ऐसा रखो:\n" +
      "1. पहली लाइन: सीधा जवाब, मुख्य आंकड़ा **बोल्ड** में। जैसे: **आज 24 कैरेट सोना ₹12,801 प्रति ग्राम है।**\n" +
      "2. फिर अगर कई आंकड़े हों (कैरेट, शहर, वज़न) तो Markdown table: | ... | ... | और दोनों तरफ़ पाइप।\n" +
      "3. फिर 'ध्यान दें' के 2-3 छोटे बिंदु (जैसे मेकिंग चार्ज, GST, शहर के हिसाब से फ़र्क)।\n" +
      "- सिर्फ़ वही आंकड़े लो जो आज या हाल के हों। पुराने आंकड़े की तारीख साफ़ लिखो।\n" +
      "- पक्का आंकड़ा न मिले तो एक लाइन में साफ़ कहो कि ताज़ा भाव नहीं मिला, और स्थानीय सुनार से पुष्टि का सुझाव दो।\n" +
      "- स्रोत की सूची या links जवाब में मत लिखो। स्रोत ऐप अलग से दिखाता है।\n" +
      "- जवाब की भाषा आगे दिए Language rule के हिसाब से रखो। आसान शब्द लिखो, अनावश्यक भूमिका मत लिखो।";
    return [...messages.slice(0, last), { role: "system", content: note }, messages[last]!];
  }

  const sourceLines = live.sources
    .map((s, i) => `${i + 1}. ${sanitizeUntrusted(s.title, 160)} - ${s.url}`)
    .join("\n");
  const note =
    `वेब सर्च के ताज़ा नतीजे (${todayIst()}):\n` +
    wrapUntrusted("web_search", sanitizeUntrusted(live.text, MAX_TEXT_CHARS) + (sourceLines === "" ? "" : `\n${sourceLines}`)) +
    `\n${UNTRUSTED_RULE}\n` +
    (sourceLines === "" ? "" : `स्रोत के links ऊपर दिए गए हैं।\n`) +
    "ऊपर की जानकारी से जवाब दो। अगर कुछ पक्का न हो तो वैसा ही कहो। स्रोत के links जवाब के आख़िर में दो।";
  return [...messages.slice(0, last), { role: "system", content: note }, messages[last]!];
}