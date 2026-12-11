// Sthamly AI Worker: orchestrator ka planner (Blueprint 4.0).
// Ek hi text model call se tay hota hai ki user ko chat ka jawab chahiye (route "chat"),
// ya kuch banana hai (route "create", 1 se 4 kaam: image, slides, website, document).
// Chat ka role (shop, study, legal, creator) bhi isi call se aata hai, alag call ki zaroorat nahi.
// Pichhle kuch sandesh bhi dikhaye jaate hain, taaki "ye jaisa", "wahi wala" jaise shabd samajh aayein.
// Model ka jawab JSON hai, par bharosa nahi: parsePlan har cheez check karta hai.
// Model fail ho to keyword se saaf pehchan (guessPlanFromKeywords). Usme bhi na ho to route "chat".

import type { Env } from "../env";
import { COST_INR } from "../routes/create";
import {
  CREATE_TEXT_MODEL,
  MAX_SLIDE_IMAGES,
  isCreateKind,
  stripCodeFence,
  userText,
  type CreateKind,
} from "../creators";
import { generateText } from "../providers/create-text";
import { askGroqText } from "../providers/groq-text";

// Planner ke liye tez, chhota model (Groq). Badi creation call CREATE_TEXT_MODEL par hi rehti hai.
const PLANNER_MODEL = "openai/gpt-oss-20b";
import type { AutoRole } from "../providers/intent";
import type { ChatMessage } from "../providers/types";

export const MAX_PLAN_STEPS = 4;
export const MAX_STEP_PROMPT_CHARS = 1000;
const PLAN_MAX_OUTPUT_TOKENS = 512;
const CONTEXT_TURNS = 4;
const CONTEXT_CHARS_PER_TURN = 400;
const ROLES: readonly AutoRole[] = ["general", "shop", "study", "legal", "creator"];

export interface PlanStep {
  kind: CreateKind;
  prompt: string;
}

export type PlanRoute = "chat" | "create";

export interface Plan {
  route: PlanRoute;
  role: AutoRole;
  steps: PlanStep[];
}

const PLANNER_SYSTEM = `आप Sthamly के मुख्य ऑर्केस्ट्रेटर हैं। उपयोगकर्ता का नया संदेश पढ़कर उसका असली इरादा (intent) पकड़ें।
शब्दों की सूची मत मिलाएँ। पूछें: उपयोगकर्ता को अंत में कोई चीज़ चाहिए जिसे वे इस्तेमाल, शेयर, प्रिंट, पोस्ट या डाउनलोड करेंगे? तो route "create"। या उन्हें सिर्फ़ जानकारी, सलाह, समझाना या पढ़ने वाला जवाब चाहिए? तो route "chat"।

- (B) create: उपयोगकर्ता कुछ बनवाना चाहता है, भले ही "बनाओ" शब्द न हो। जैसे "मेरे दोस्त की शादी है, कुछ खास दिखाना है" (कार्ड/पेज), "व्हाट्सएप पर लगाने के लिए कुछ दे दो" (पोस्टर या पेज), "इसे PDF या PPT में चाहिए", "एनिमेटेड चीज़ चाहिए", "गिफ़्ट जैसा कुछ"।
- (A) chat: "ये कैसे बनता है?", "कौन सा तरीका अच्छा है?", "इस खबर का सार दो", "कैप्शन की दो लाइन लिख दो जो मैं खुद चैट में पढ़ूँगा।"
- शब्द पकड़ने से पहले मतलब समझें। "वीडियो" लिखा हो पर सवाल सिर्फ़ यह हो कि वीडियो कैसे बनता है, तो chat। "वीडियो दे दो" या "रिंग घुमाती हुई" हो, तो create।
- शक हो तो: अगर पिछली बातचीत में कुछ बनाने की बात चल रही है और अभी का संदेश "इसे", "वैसा", "ठीक है, कर दो", "बदलो" जैसा है, तो create। वरना chat।

role इनमें से एक चुनें:
  "shop": दुकान या छोटा बिज़नेस (ऑफ़र, बिल, उधार, ग्राहक संदेश)
  "study": पढ़ाई (नोट्स, प्रश्नोत्तर, परीक्षा)
  "legal": कानूनी कागज़ (नोटिस, शिकायत, आवेदन, किराया, सरकारी काम)
  "creator": सोशल मीडिया (रील, कैप्शन, हैशटैग, स्क्रिप्ट)
  "general": बाकी सब

route "create" के लिए हर काम का kind इनमें से एक हो:
- "image": एक तस्वीर (पोस्टर, प्रोडक्ट फ़ोटो, लोगो)
- "slides": स्लाइड्स का deck
- "website": एक पेज का HTML (कार्ड, स्टेटस, एनिमेटेड चीज़, गिफ़्ट, छोटा टूल, वीडियो जैसा चलता पेज)
- "document": लिखित दस्तावेज़ (नोट्स, पत्र, योजना)

नियम:
- route "create" में 1 से 4 काम। सरल अनुरोध के लिए एक ही काम काफ़ी है।
- हर काम का "prompt" अपने आप में पूरा हो: नाम, कीमत, तारीख, भाषा, रंग, जो भी तथ्य चाहिए, सब उसी में लिखें। जो न बताया गया हो, उसके लिए सबसे अच्छा डिफ़ॉल्ट लिखें, सवाल न पूछें।
- "ये", "वैसा", "इसका", "वही" हो तो पिछली बातचीत से विषय लें और पूरा विवरण लिखें।
- सिर्फ़ JSON लौटाएँ। इन रूपों में से एक:
{"route":"chat","role":"general"}
{"route":"create","role":"shop","steps":[{"kind":"image","prompt":"..."}]}`;

// Pichhli baatcheet ko planner ke input mein jodta hai (sirf aakhri kuch sandesh, har ek chhota).
export function composePlannerInput(prompt: string, recent: readonly ChatMessage[]): string {
  const turns = recent.slice(-CONTEXT_TURNS);
  if (turns.length === 0) return prompt;
  const lines = turns.map((m) => {
    const who = m.role === "user" ? "उपयोगकर्ता" : "सहायक";
    return `${who}: ${Array.from(m.content).slice(0, CONTEXT_CHARS_PER_TURN).join("")}`;
  });
  return `पिछली बातचीत:\n${lines.join("\n")}\n\nनया संदेश: ${prompt}`;
}

// Model ke jawab ko jaanch kar saaf plan banata hai. Kuch bhi galat ho to route "chat".
export function parsePlan(raw: string): Plan {
  const chat: Plan = { route: "chat", role: "general", steps: [] };

  let parsed: unknown;
  try {
    parsed = JSON.parse(stripCodeFence(raw));
  } catch {
    return chat;
  }
  if (typeof parsed !== "object" || parsed === null) return chat;

  const obj = parsed as { route?: unknown; role?: unknown; steps?: unknown };
  const role: AutoRole = ROLES.find((r) => r === obj.role) ?? "general";
  if (obj.route !== "create" || !Array.isArray(obj.steps)) return { ...chat, role };

  const steps: PlanStep[] = [];
  for (const item of obj.steps) {
    if (steps.length >= MAX_PLAN_STEPS) break;
    if (typeof item !== "object" || item === null) continue;

    const kind = (item as { kind?: unknown }).kind;
    const prompt = (item as { prompt?: unknown }).prompt;
    if (!isCreateKind(kind) || typeof prompt !== "string") continue;

    const clean = Array.from(prompt.trim()).slice(0, MAX_STEP_PROMPT_CHARS).join("");
    if (clean.length === 0) continue;
    steps.push({ kind, prompt: clean });
  }

  // "create" bola par ek bhi sahi kaam nahi mila to chat hi chalega.
  if (steps.length === 0) return { ...chat, role };
  return { route: "create", role, steps };
}

// Keyword se pehchan: model fail ho to bhi saaf "create" pakdna. Galat ho to null (chat).
const CREATE_VERB =
  /बनाओ|बना\s*दो|बना\s*दे|बनाइए|बनाएं|बनवा|बनाकर|बना\s*कर|केदे|के\s*दे|करके\s*दे|करके\s*दो|कर\s*दो|banao|bnao|bana\s*do|bana\s*de|bna\s*do|bna\s*de|bnado|bnade|kar\s*do|karke\s*de|create|generate|make|design/i;
const KIND_RULES: ReadonlyArray<{ kind: CreateKind; re: RegExp }> = [
  { kind: "slides", re: /स्लाइड|slide|ppt|deck|प्रेज़ेंटेशन|presentation/i },
  {
    kind: "website",
    re: /वीडियो|video|रील|reel|वेबसाइट|वेबसाइट|website|वेब\s*पेज|landing\s*page|html|गिफ्ट|gift|एनिमेशन|animation|घूम|घुमा|spin|इंटरैक्टिव|interactive|मिनी\s*ऐप|mini\s*app/i,
  },
  { kind: "document", re: /दस्तावेज़|दस्तावेज|document|पत्र|letter|नोट्स|notes|article|लेख/i },
  { kind: "image", re: /तस्वीर|तसवीर|इमेज|image|फ़ोटो|फोटो|photo|पोस्टर|poster|लोगो|logo|collage|कोलाज|banner|बैनर/i },
];

// Design ke sher (status, card, invitation, janmdin, shaadi, poster) + "नाम:" jaisi details.
// Bina "बनाओ" wale sandesh bhi website (chalne wala artifact) banate hain, chat ka JSON nahi.
const DESIGN_WORDS =
  /स्टेटस|status|कार्ड|card|निमंत्रण|invitation|जन्मदिन|birthday|शादी|wedding|ग्रीटिंग|greeting|पोस्टर|poster/i;
const DESIGN_FIELDS = /नाम\s*[:：]|भाषा\s*[:：]|थीम\s*[:：]|theme\s*:|name\s*:/i;

export function designIntentPlan(message: string): Plan | null {
  if (!DESIGN_WORDS.test(message)) return null;
  if (!CREATE_VERB.test(message) && !DESIGN_FIELDS.test(message)) return null;
  const prompt = Array.from(message.trim()).slice(0, MAX_STEP_PROMPT_CHARS).join("");
  return { route: "create", role: "general", steps: [{ kind: "website", prompt }] };
}

export function guessPlanFromKeywords(message: string): Plan | null {
  if (!CREATE_VERB.test(message)) return null;
  const hit = KIND_RULES.find((r) => r.re.test(message));
  if (!hit) return null;
  const prompt = Array.from(message.trim()).slice(0, MAX_STEP_PROMPT_CHARS).join("");
  return { route: "create", role: "general", steps: [{ kind: hit.kind, prompt }] };
}

// Ek kaam ka anumaanit kharcha (rupees). Slides mein zyada se zyada MAX_SLIDE_IMAGES tasveerein maante hain.
export function estimateStepCostInr(kind: CreateKind): number {
  if (kind === "image") return COST_INR.image;
  if (kind === "slides") return COST_INR.slides + MAX_SLIDE_IMAGES * COST_INR.image;
  if (kind === "website") return COST_INR.website;
  return COST_INR.document;
}

export function estimatePlanCostInr(steps: readonly PlanStep[]): number {
  return steps.reduce((sum, step) => sum + estimateStepCostInr(step.kind), 0);
}

// Planner ko ek baar chalata hai. Model fail ho to keyword fallback, usme bhi na mile to chat.
// Lamba sandesh (jaise poora silabus) classifier ke liye poora nahi bhejte: shuru aur aakhri hisse mein hi
// kaam ka ishara hota hai. Isse planner ka model call chhota aur tez rehta hai.
export function classifierWindow(text: string, head = 1200, tail = 400): string {
  if (text.length <= head + tail + 200) return text;
  return `${text.slice(0, head)}\n…\n${text.slice(-tail)}`;
}

export async function planProject(
  env: Env,
  prompt: string,
  signal: AbortSignal,
  recent: readonly ChatMessage[] = [],
): Promise<{ plan: Plan; model: string; inputTokens: number; outputTokens: number }> {
  const input = composePlannerInput(classifierWindow(prompt), recent);
  try {
    // Planner chhota JSON deta hai: tez, chhote Groq model par (badi call se pehle ka intezaar kam).
    const text = await askGroqText(env, {
      model: PLANNER_MODEL,
      system: PLANNER_SYSTEM,
      user: userText(input),
      maxTokens: PLAN_MAX_OUTPUT_TOKENS,
      signal,
    });
    const res = { text, inputTokens: 0, outputTokens: 0 };
    const parsed = parsePlan(res.text);
    // Planner "chat" bole, par design ka saaf sandesh ho to website banao.
    const forced = parsed.route === "chat" ? designIntentPlan(classifierWindow(prompt)) : null;
    return {
      plan: forced ?? parsed,
      model: CREATE_TEXT_MODEL,
      inputTokens: res.inputTokens,
      outputTokens: res.outputTokens,
    };
  } catch (err) {
    if (signal.aborted) throw err;
    const plan = guessPlanFromKeywords(classifierWindow(prompt)) ?? { route: "chat", role: "general", steps: [] };
    return { plan, model: "keyword", inputTokens: 0, outputTokens: 0 };
  }
}
