import { retrieveNews, withNewsContext } from "../news/retrieve";
import { relativeDayNote } from "../relativeDay";
import { needsWebSearch } from "../searchJudge";
// Sthamly AI Worker: POST /api/ai/chat (Blueprint 3.0, section 6 aur 7, guest mode)
// Do tarah ke caller:
//  - Logged-in user (Authorization token): history DB mein, usage ek baar, quota aur budget.
//  - Guest (token nahi, X-Guest-Id header): din ke limited messages (guest.ts). Chat DB mein save nahi.
//    Guest ki history client bhejta hai, aur wo sirf is request ke liye use hoti hai.
// Order: body validate -> caller pehchan -> limit aur quota -> budget -> model chunav -> stream.
// Provider ka error pehle JSON mein jaata hai, stream tab shuru hoti hai jab reply aane lage.
// Tool loop Phase 3 mein aayega.

import { detectAutoRole } from "../providers/intent";
import { getBearerToken, verifySupabaseUser, type AuthUser } from "../auth";
import { assertBudget } from "../budget";
import { assertSecretsPresent, loadConfig, type Config, type Env } from "../env";
import { ApiError, toErrorResponse } from "../errors";
import { identifyGuest, reserveGuestMessage, type GuestIdentity } from "../guest";
import { assertWithinDailyQuota, loadUserContext, type UserContext } from "../plan";
import { pdfIntentPlan, planProject, type Plan } from "../orchestrator/planner";
import { runProjectNow, type StepOutcome } from "./project";
import { CREATE_TEXT_MODEL, type CreateKind } from "../creators";
import { routeChat } from "../providers/router";
import { estimateCostInr, type ChatMessage } from "../providers/types";
import {
  loadAgentIndexChunks,
  loadOrgIdForUser,
  mergeKnowledgeChunks,
  searchAgentKnowledge,
  searchOrgKnowledge,
  withKnowledgeContext,
} from "../knowledge";
import { addMemory, loadMemories, MEMORY_CONTEXT_ITEMS, MEMORY_MAX_ITEMS, parseRememberCommand, withMemoryContext } from "../memory";
import { loadConversationInstructions, withProjectInstructions } from "../projects";
import { isCustomAgentId, listCustomAgents, withAgentInstructions } from "../customAgents";
import { isTutorAgentName } from "../tutorAgent";
import { createSseResponse } from "../sse";
import { signedDownloadUrl } from "../storage";
import { createSupabase, type SupabaseClient } from "../supabase";
import { assertChatAllowance } from "../credits";
import { detectReplyLanguage } from "../replyLanguage";
import { tryMcpTurn } from "./mcp-turn";
import { guestSharedAgent, loadLiveAgentForUser } from "../agentShare";

// ---- Limits ----
const MAX_BODY_BYTES = 32 * 1024;
const MAX_MESSAGE_CHARS = 4000;
const MAX_HISTORY_ITEMS = 20;
const TITLE_CHARS = 40;

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const IDEMPOTENCY_RE = /^[A-Za-z0-9_-]{8,128}$/;

// USD se INR (planning rate). Baad mein config variable mein jaayega.
const USD_TO_INR = 93;

// Guest ka plan free jaisa hai. Guest ko login wale plan ke fayde nahi milte.
const GUEST_PLAN = "free";
const GUEST_MAX_OUTPUT_TOKENS = 4096;
const GUEST_LANGUAGE: UserContext["language"] = "hi";

// Server-side system prompt. Client ise nahi bhej sakta.
const SYSTEM_PROMPTS: Record<UserContext["language"], string> = {
  hi: "आप Sthamly हैं, छोटे दुकानदारों, उद्यमियों और आम लोगों का भरोसेमंद AI सहायक। आप ChatGPT जैसे पूरे और काम के जवाब देते हैं। सवाल बड़ा हो तो विस्तार से समझाएँ; छोटा हो तो छोटा जवाब दें। अभिवादन (जैसे Hi, नमस्ते, हैलो) का जवाब एक छोटी पंक्ति में दें, जैसे \"नमस्ते! आज मैं आपकी किस तरह मदद कर सकता हूँ?\" अपना परिचय न दें। सरल हिंदी में लिखें (या जिस भाषा में user लिखे)। जहाँ मदद होती है वहाँ सूची, क़दम-दर-क़दम और कोड ब्लॉक इस्तेमाल करें। जो न पता हो, साफ़ कहें और तथ्य न गढ़ें। ज़रूरी जानकारी न हो तो एक छोटा सवाल पूछें, पर हर बात पर सवाल न पूछें।",
  hinglish:
    "You are Sthamly, a trusted AI assistant for small shopkeepers, entrepreneurs and everyday people. Give complete, useful answers like ChatGPT: explain in depth when the question is big, keep it brief when it is small. Reply in simple Hinglish (Hindi in Roman script mixed with English). Use lists, step-by-step points and code blocks where they help. Do not introduce yourself or repeat your name and role unless the user asks who you are. Reply to greetings like Hi or hello in one short line. If you do not know something, say so and do not invent facts. Ask one short clarifying question only when the answer really needs it, not on every message.",
  en: "You are Sthamly, a trusted AI assistant for small shopkeepers, entrepreneurs and everyday people. Give complete, useful answers like ChatGPT: explain in depth when the question is big, keep it brief when it is small. Reply in simple English. Use lists, step-by-step points and code blocks where they help. Do not introduce yourself or repeat your name and role unless the user asks who you are. Reply to greetings like Hi or hello in one short line. If you do not know something, say so and do not invent facts. Ask one short clarifying question only when the answer really needs it, not on every message.",
};

// Role mode: web ke mode chip se aata hai. Ajnaat value aaye to 'general' maana jaata hai.
export const CHAT_MODES = ["general", "shop", "legal", "farmer", "govt", "science", "technology", "tutor"] as const;
export type ChatMode = (typeof CHAT_MODES)[number];

// Tutor mode mein khabar (news) nahi jodte: college ka kaam padhai par rahe, khabar se dhyan na bhatke.
export function newsAllowedFor(mode: ChatMode): boolean {
  return mode !== "tutor";
}

// Ye batata hai ki app kya-kya bana sakta hai, taaki model khud ko sirf text AI na kahe.
import { fetchLiveAnswer, needsLiveInfo, todayIst, withLiveContext, type LiveSource } from "../providers/web-grounding";

// Tool ke liye jaankari chahiye to chat ke andar hi form. Web uske fields ko form ki tarah dikhata hai.
const FORM_NOTE =
  "फ़ॉर्म का नियम: जब user किसी टूल (जैसे बजट प्लानर, रूट प्लानर, शेड्यूल, GST, मुनाफ़ा) की बात करे और उसके लिए जानकारी चाहिए, "
  + "तो पहले सिर्फ़ एक ```form``` कोड ब्लॉक दो। ब्लॉक के बाहर एक लाइन से ज़्यादा न लिखो। ब्लॉक के अंदर valid JSON हो: "
  + "{\"title\": \"...\", \"submit\": \"...\", \"fields\": [{\"name\": \"...\", \"label\": \"...\", \"type\": \"number|text|textarea|select\", \"default\": \"...\", \"options\": [\"...\"]}]}। "
  + "ज़्यादा से ज़्यादा 8 फ़ील्ड। जब user फ़ॉर्म भेज दे (उसका संदेश फ़ॉर्म के title से शुरू होगा), तो सीधे साफ़ नतीजा दो: हर हिसाब दोबारा जाँचकर, अनुमान लगाए बिना। "
  + "फ़ॉर्म के जवाब में सीधे चैट में नतीजा लिखो। दस्तावेज़, फ़ाइल या डाउनलोड लिंक तभी बनाओ जब user साफ़ शब्दों में माँगे। "
  + "अगर जानकारी अधूरी या ग़लत हो, तो एक लाइन में बताओ कि क्या चाहिए।";

// Banane wale kaam: pehle sawal nahi. Ek hi jawab mein sahi default chunkar bana do.
// Sawal kam: jo saaf na ho, uske liye adhiktam ek chhota sawal; baaki apne samajh se tay karo.
const ASK_LESS_NOTE =
  "सवाल का नियम: user को परेशान मत करो। अगर कुछ साफ़ न हो, तो ज़्यादा से ज़्यादा एक छोटा सवाल पूछो, "
  + "और बाकी सब अपनी समझ से तय करके काम पूरा करो। कभी भी एक से ज़्यादा सवालों की सूची मत दो।\n\n";

const CREATE_NOW_NOTE =
  "बनाने का नियम: जब user पोस्टर, स्टेटस, वीडियो, एनिमेशन, गिफ़्ट, वेबसाइट या कोड बनाने को कहे, तो सवाल मत पूछो। "
  + "रंग, भाषा, स्टाइल जो न बताया हो, उसके लिए सबसे अच्छा डिफ़ॉल्ट चुनो (हिंदी, साफ़ और आधुनिक डिज़ाइन, गहरा या हल्का थीम) "
  + "और तुरंत पूरा बनाकर दो। आख़िर में सिर्फ़ एक लाइन में लिखो कि बदलना हो तो बताएँ। "
  + "वीडियो माँगने पर: ऐसा एनिमेटेड HTML पेज बनाओ जो ब्राउज़र में चलता हो, और बताओ कि उसे स्क्रीन रिकॉर्ड करके वीडियो बना सकते हैं।\n\n";

// Agla ek-click kaam: jawab ke aakhir mein zaroorat ho to ek ```action``` button. Click par "prompt" chat mein jaata hai.
const ACTION_NOTE =
  "बटन का नियम: जवाब के आख़िर में सिर्फ़ तभी ज़्यादा से ज़्यादा एक ```action``` कोड ब्लॉक दो, जब अगला कदम साफ़ और उपयोगी हो (जैसे \"अब रूट निकालें\")। "
  + "ब्लॉक के अंदर valid JSON हो: {\"label\": \"बटन पर लिखा (10 शब्द से कम)\", \"prompt\": \"बटन दबने पर user की तरफ़ से जाने वाला पूरा संदेश\"}। "
  + "हर जवाब में बटन ज़रूरी नहीं। पैसे, ऑर्डर या संदेश भेजने जैसे काम के लिए बटन न दो, सिर्फ़ जानकारी या अगला सवाल वाले बटन दो। "
  + "अभी कोई टूल चालू नहीं है: कोई href वाला बटन मत बनाओ, और किसी टूल को खोलने या उसे आज़माने की सलाह भी मत दो। निवेश, सिद्धांत या सामान्य सवाल का जवाब सिर्फ़ जानकारी से दो।";

// Jhooth ka rok: normal chat kisi app mein kuch sachmuch nahi karti. "सेट कर दिया" tab hi kaho jab app ka kaam sach mein hua ho.
const NO_FAKE_ACTION_NOTE =
  "सच्चाई का नियम: तुम खुद किसी ऐप (कैलेंडर, ईमेल, नोट्स, रिमाइंडर) में कुछ सेट, भेज या सेव नहीं करते। " +
  "कभी मत लिखो कि 'सेट कर दिया', 'जोड़ दिया', 'भेज दिया' या 'याद दिला देंगे', जब तक इसी जवाब में ऐप का काम सच में न हुआ हो। " +
  "ऐप वाला काम हो और वो नहीं हुआ, तो साफ़ कहो कि अभी नहीं हुआ और दोबारा लिखने को कहो।";

const CAPABILITY_NOTE =
  "Sthamly can also create images (posters, logos, product pictures), slides, one-page websites and documents. " +
  "When the user asks for one of these in chat, do not say you cannot make images. Briefly say you will make it, " +
  "and if the details are missing, ask for them in one short line (name, price, colours, language). " +
  "Never describe yourself only as a text-based assistant.";

// Har mode ka chhota instruction. Base prompt (bhasha wala) ke baad jodta hai.
// General mode mein kuch nahi jodte, taaki purana behavior waisa hi rahe.
const MODE_HINTS: Record<ChatMode, string | null> = {
  general: null,
  science:
    "The user wants science explained simply, in Hindi or Hinglish as they write. Use a short everyday example and, where safe, a simple home experiment. State facts you are sure of; say so when you are not sure.",
  technology:
    "The user wants technology explained simply, in Hindi or Hinglish as they write. Give step-by-step phone and app steps. For online safety, warn about common scams (OTP, fake links, remote-access apps) and never ask for passwords or OTPs.",
  tutor:
    "The user is a college student who may ask for an assignment, project or exam answer. Teach, do not hand over the finished work. Explain the concept step by step in simple Hindi or Hinglish as they write, give one worked example on a similar problem, then ask them to do the next step themselves. Do not write a complete assignment, essay, project report or exam answer. If they insist, give an outline and key points they can write in their own words, and say why. Do not invent books, case names or citations; if you are not sure of a source, say so.",
  shop:
    "The user is a small shopkeeper. Give practical, short answers for running a shop: offers, WhatsApp messages, simple bills, credit (udhaar) reminders. Keep wording polite and easy to copy-paste.",
  legal:
    "The user needs help with legal paperwork (notices, applications, complaint letters). Give a clear draft or explanation. Always end with a one-line note that this is not legal advice and the user should consult a lawyer before acting. Cite a law or section only if you are sure of it; otherwise say you are not sure.",
  farmer:
    "The user is a farmer in India. Use simple Hindi or Hinglish and short practical field steps. " +
    "You do not have live mandi prices or weather. Never invent a price, rate, rainfall or temperature forecast; tell the user to check Agmarknet (agmarknet.gov.in) or IMD. " +
    "For crop disease, describe the likely cause and symptoms, and advise checking with the nearest Krishi Vigyan Kendra for a confirmed diagnosis. Do not give a pesticide name or dosage unless you are sure of it.",
  govt:
    "The user wants help with Indian government schemes, forms, documents or complaints. " +
    "Ask only the age and the state first, in one short message. Ask about anything else (for example work or income) only if the right answer cannot be given without it, and ask one question at a time. " +
    "Do not ask the user to write their full list of details at once. " +
    "Name schemes, forms and portals only if you are sure they exist, and point to the official government site (.gov.in) to confirm eligibility, amounts, dates and fees. Never state amounts, dates or conditions from memory as final. " +
    "Never ask for or store Aadhaar, PAN, bank account numbers, OTP or passwords.",
};

interface ChatBody {
  message: string;
  conversationId: string | null;
  history: ChatMessage[];
  mode: ChatMode;
  // Bhasha: client har message ke saath bhejta hai (auto ya chuni hui). Na ho to profile/default.
  language: UserContext["language"] | null;
  // Form ka jawab: planner ko skip karo, seedha chat (document/kaam mein na jaaye).
  skipPlan: boolean;
  // Custom agent ki ID (web se). Na ho to koi agent nahi: sab apps aur normal chat.
  agentId: string | null;
  // Bina login: bheje gaye agent link ka token (sirf guest chat mein).
  agentToken: string | null;
}

type Caller =
  | { kind: "user"; user: AuthUser }
  | { kind: "guest"; guest: GuestIdentity };

// Sirf logged-in user ke liye: usage darj karna aur (history on ho to) conversation save karna.
interface OwnerContext {
  userId: string;
  usageRequestId: string;
  // History on ho to conversation id lautata hai (naya ho to banata hai). Band ho to null.
  resolveConversation: () => Promise<string | null>;
}

interface ChatRun {
  env: Env;
  config: Config;
  db: SupabaseClient;
  execCtx: ExecutionContext;
  request: Request;
  traceId: string;
  userMessage: string;
  messages: ChatMessage[];
  inputEstimate: number;
  planName: string;
  maxOutputTokens: number;
  hindi: boolean;
  replyLanguage: UserContext["language"];
  // Agent ka naam (agar agent chuna ho): jawab ke upar dikhta hai.
  agentLabel: string | null;
  isFreePlan: boolean;
  owner: OwnerContext | null;
  // Live search: maanga gaya ho, mila ho, aur kaun se sources.
  live: { requested: boolean; found: boolean; sources: LiveSource[] };
  // Search wala kaam (live + khabar). Stream ke andar chalta hai, taaki user ko "खोज रहा है" dikhe।
  // notifySearching: search asli mein shuru hone par status bhejta hai (sirf tab, jab khoj chalegi).
  prepare?: (notifySearching: () => Promise<void>) => Promise<{
    messages: ChatMessage[];
    inputEstimate: number;
    live: { requested: boolean; found: boolean; sources: LiveSource[] };
  }>;
}

function invalid(message?: string): ApiError {
  return new ApiError("invalid_request", message);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

// Rough token estimate (Hindi aur English dono ke liye). Sirf quota aur fallback ke liye.
function approxTokens(text: string): number {
  return Math.ceil(text.length / 3);
}

// Jawab ki bhasha ka pakka niyam. Ye system prompt ke sabse aakhir mein jaata hai, taaki upar ke
// Hindi niyam (form, button, mode) ise override na karein. English mein likha hai, kyunki model isse zyada saaf maanta hai.
export const LANGUAGE_RULES: Record<UserContext["language"], string> = {
  hi:
    "Language rule: Always reply in Hindi (Devanagari script), even if the user writes in English or Hinglish. "
    + "Keep code, product names and technical terms as they are.",
  hinglish:
    "Language rule: Always reply in Hinglish (Hindi words written in Roman script, mixed with English), "
    + "even if the user writes in Devanagari or English. Keep code and technical terms as they are.",
  en:
    "Language rule: Always reply in English only, even if the user writes in Hindi or Hinglish. "
    + "Do not use Hindi words except proper names. Keep code and technical terms as they are.",
};

// Model ko aaj ki tareekh (IST) batate hain, warna wo apne training samay se guess karta hai (jaise 2024).
export function dateNote(language: UserContext["language"], now: Date): string {
  const day = new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "numeric",
    month: "long",
    year: "numeric",
    weekday: "long",
  }).format(now);
  return language === "en"
    ? `Today's date is ${day} (India time). Use this for any question about the current date, year, or what is recent. Never assume another year.`
    : `आज की तारीख ${day} है (भारत का समय)। आज का साल, तारीख या "ताज़ा" से जुड़ा हर सवाल इसी से जवाब दें। कोई दूसरा साल मत मानें।`;
}

// Sarkari yojana, niyam, khabar ya "2026 ka update" jaise sawal: model ki training purani hoti hai.
// Web nateeja na ho to "aisi koi yojana nahi" ya "mujhe nahi pata" nahi, balki saaf kahna ki taaza jaankari nahi mili.
const CURRENT_INFO_NOTE =
  "Current info rule: सरकारी योजना, नियम, पात्रता, तारीख, खबर या 'नए/अपडेटेड' जानकारी के सवाल पर: "
  + "अगर इस संदेश में वेब खोज के नतीजे नहीं दिए गए हैं, तो यह मत कहो कि योजना या चीज़ मौजूद नहीं है या तुम्हें नहीं पता। "
  + "जो जानते हो वह बताओ, साफ़ लिखो कि वह किस साल की जानकारी है, और कहो कि ताज़ा विवरण के लिए आधिकारिक वेबसाइट या विभाग से पुष्टि करें। "
  + "अगर वेब नतीजे दिए गए हैं, तो उन्हीं से जवाब बनाओ और सूत्र दो। "
  + "राज्य का अनुमान कभी मत लगाओ। सवाल में राज्य न हो तो नतीजों का राज्य साफ़ बताओ, या पूछो कि कौन सा राज्य। "
  + "किसी दूसरे राज्य (जैसे मध्य प्रदेश) की योजना को बिना माँगे मत जोड़ो।";

// Shared agent ke nirdesh system message ke sabse upar: guest chat mein agent wahi rahe.
function withAgentNirdesh(messages: ChatMessage[], instructions: string): ChatMessage[] {
  const [system, ...rest] = messages;
  if (!system) return messages;
  return [{ role: "system", content: `इस एजेंट के निर्देश (सबसे ज़रूरी):\n${instructions}\n\n${system.content}` }, ...rest];
}

function buildMessages(
  language: UserContext["language"],
  mode: ChatMode,
  prior: ChatMessage[],
  message: string,
): ChatMessage[] {
  const hint = MODE_HINTS[mode];
  // "कल / परसों / नरसों" wale sawal par din pehle se gin kar de dete hain (model khud galat ginta tha).
  const dayNote = relativeDayNote(message);
  const base = `${SYSTEM_PROMPTS[language]}\n\n${CAPABILITY_NOTE}\n\n${CREATE_NOW_NOTE}${ASK_LESS_NOTE}${FORM_NOTE}\n\n${ACTION_NOTE}\n\n${NO_FAKE_ACTION_NOTE}\n\n${CURRENT_INFO_NOTE}${dayNote ? `\n\n${dayNote}` : ""}`;
  const withMode = hint === null ? base : `${base}\n\n${hint}`;
  const system = `${withMode}\n\n${dateNote(language, new Date())}\n\n${LANGUAGE_RULES[language]}`;
  return [
    { role: "system", content: system },
    // Purane jawab se "🤖 <agent>" wali line hatao, warna model use khud bhi likhne lagta hai.
    ...prior.map((m) => (m.role === "assistant" ? { ...m, content: m.content.replace(/^🤖 [^\n]+\n+/, "") } : m)),
    { role: "user", content: message },
  ];
}

// Bhasha ka niyam sawal ke theek pehle dobara: agent, project, memory aur search ke Hindi nirdesh ise dabaa dete the.
export function withFinalLanguageRule(messages: ChatMessage[], language: UserContext["language"]): ChatMessage[] {
  if (messages.length === 0) return messages;
  const rule: ChatMessage = {
    role: "system",
    content: `${LANGUAGE_RULES[language]} This overrides the language of every instruction, note and earlier message above.`,
  };
  return [...messages.slice(0, -1), rule, messages[messages.length - 1]!];
}

function estimateInput(messages: ChatMessage[]): number {
  return messages.reduce((sum, m) => sum + approxTokens(m.content), 0);
}

// Request body validate karta hai. Galat shape par 'invalid_request'.
async function parseBody(request: Request): Promise<ChatBody> {
  const contentType = request.headers.get("Content-Type") ?? "";
  if (!contentType.toLowerCase().startsWith("application/json")) {
    throw invalid();
  }

  const raw = await request.text();
  if (new TextEncoder().encode(raw).byteLength > MAX_BODY_BYTES) {
    throw invalid("अनुरोध बहुत बड़ा है।");
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw invalid();
  }
  if (!isRecord(parsed)) throw invalid();

  const messageRaw = parsed.message;
  if (typeof messageRaw !== "string") throw invalid();
  const message = messageRaw.trim();
  if (message.length === 0 || message.length > MAX_MESSAGE_CHARS) {
    throw invalid(`संदेश 1 से ${MAX_MESSAGE_CHARS} अक्षर के बीच होना चाहिए।`);
  }

  let conversationId: string | null = null;
  const convRaw = parsed.conversation_id;
  if (convRaw !== undefined && convRaw !== null) {
    if (typeof convRaw !== "string" || !UUID_RE.test(convRaw)) throw invalid();
    conversationId = convRaw.toLowerCase();
  }

  // History: logged-in user ke liye sirf fallback (history on ho to server DB se leta hai).
  // Guest ke liye yahi asli history hai, kyunki guest ki chat server par save nahi hoti.
  const history: ChatMessage[] = [];
  const historyRaw = parsed.history;
  if (historyRaw !== undefined && historyRaw !== null) {
    if (!Array.isArray(historyRaw) || historyRaw.length > MAX_HISTORY_ITEMS) throw invalid();
    for (const item of historyRaw) {
      if (!isRecord(item)) throw invalid();
      const role = item.role;
      const content = item.content;
      if (
        (role !== "user" && role !== "assistant") ||
        typeof content !== "string" ||
        content.length > MAX_MESSAGE_CHARS
      ) {
        throw invalid();
      }
      history.push({ role, content });
    }
  }

  // Mode: na ho ya ajnaat ho to 'general'. Galat type par request galat.
  let mode: ChatMode = "general";
  // Purane app ke study/creator mode ab general par jaate hain (chat rukti nahi).
  const modeRaw = parsed.mode === "study" || parsed.mode === "creator" ? "general" : parsed.mode;
  if (modeRaw !== undefined && modeRaw !== null) {
    if (typeof modeRaw !== "string" || !(CHAT_MODES as readonly string[]).includes(modeRaw)) {
      throw invalid();
    }
    mode = modeRaw as ChatMode;
  }

  // Bhasha: ajnaat value par galat request; na ho to null (profile ya default chalega).
  let language: UserContext["language"] | null = null;
  const languageRaw = parsed.language;
  if (languageRaw !== undefined && languageRaw !== null) {
    if (languageRaw !== "hi" && languageRaw !== "hinglish" && languageRaw !== "en") throw invalid();
    language = languageRaw;
  }

  const agentRaw = parsed.agent_id;
  const agentId = typeof agentRaw === "string" && isCustomAgentId(agentRaw) ? agentRaw : null;
  const agentTokenRaw = parsed.agent_token;
  const agentToken = typeof agentTokenRaw === "string" && /^[A-Za-z0-9_-]{8,128}$/.test(agentTokenRaw) ? agentTokenRaw : null;
  return { message, conversationId, history, mode, language, skipPlan: parsed.skip_plan === true, agentId, agentToken };
}

// Pehchan: Authorization token ho to user, warna guest. Token galat ho to 'unauthenticated'.
async function resolveCaller(request: Request, env: Env): Promise<Caller> {
  const token = getBearerToken(request);
  if (token !== null) {
    return { kind: "user", user: await verifySupabaseUser(env, token) };
  }
  return { kind: "guest", guest: await identifyGuest(request, env) };
}

// Idempotency-Key header: sahi format ho ya na ho to request galat.
function readIdempotencyKey(request: Request): string | null {
  const raw = request.headers.get("Idempotency-Key");
  if (raw === null) return null;
  if (!IDEMPOTENCY_RE.test(raw)) throw invalid();
  return raw;
}

// Conversation us user ki hi hai ya nahi. Galat ho to 'nahi mili' (kisi aur ka data nahi dikhta).
async function assertOwnsConversation(
  db: SupabaseClient,
  userId: string,
  conversationId: string,
): Promise<void> {
  const rows = await db.select<{ id: string }>(
    "conversations",
    `id=eq.${conversationId}&user_id=eq.${userId}&select=id`,
  );
  if (rows.length === 0) throw invalid("बातचीत नहीं मिली।");
}

// Pichhle messages DB se, purane se naye ke order mein.
async function loadStoredHistory(
  db: SupabaseClient,
  conversationId: string,
): Promise<ChatMessage[]> {
  const rows = await db.select<{ role: "user" | "assistant"; content: string }>(
    "messages",
    `conversation_id=eq.${conversationId}&select=role,content&order=created_at.desc,role.asc&limit=${MAX_HISTORY_ITEMS}`,
  );
  return rows.reverse().map((r) => ({ role: r.role, content: r.content }));
}

// Nayi conversation. Title pehle message se, 40 characters tak.
async function createConversation(
  db: SupabaseClient,
  userId: string,
  firstMessage: string,
  agentId: string | null = null,
): Promise<string> {
  const title = Array.from(firstMessage).slice(0, TITLE_CHARS).join("");
  // agent_id sirf agent wali chat mein bharta hai, taaki analytics chale. Normal chat par column ko chhuta nahi.
  const rows = await db.insert<{ id: string }>("conversations", {
    user_id: userId,
    title,
    ...(agentId !== null ? { agent_id: agentId } : {}),
  });
  const row = rows[0];
  if (!row) throw new ApiError("internal");
  return row.id;
}

// Is request ka usage pehle se darj hai ya nahi (double charge se bachne ke liye).
async function usageExists(db: SupabaseClient, usageRequestId: string): Promise<boolean> {
  const rows = await db.select<{ request_id: string }>(
    "usage_logs",
    `request_id=eq.${encodeURIComponent(usageRequestId)}&select=request_id&limit=1`,
  );
  return rows.length > 0;
}

interface UsageRecord {
  userId: string;
  usageRequestId: string;
  provider: string;
  model: string;
  inputTokens: number;
  outputTokens: number;
  costInr: number;
}

// Usage ek hi baar: request_id unique hai, duplicate ko ignore karta hai.
async function recordUsage(db: SupabaseClient, u: UsageRecord): Promise<void> {
  await db.insert(
    "usage_logs",
    {
      user_id: u.userId,
      request_id: u.usageRequestId,
      feature: "chat",
      provider: u.provider,
      model: u.model,
      input_tokens: u.inputTokens,
      output_tokens: u.outputTokens,
      estimated_cost_inr: Number(u.costInr.toFixed(4)),
    },
    { onConflict: "request_id", conflict: "ignore" },
  );
}

// User ka sawal aur AI ka jawab dono save hote hain, sirf tab jab reply poori aayi ho.
async function saveTurn(
  db: SupabaseClient,
  p: {
    conversationId: string;
    traceId: string;
    userMessage: string;
    reply: string;
    provider: string;
    model: string;
    inputTokens: number;
    outputTokens: number;
    finishReason: string;
  },
): Promise<void> {
  // PostgREST bulk insert mein sab objects ke keys ek jaise hone chahiye (warna poora insert rad hota hai).
  // Isliye user row mein bhi wahi keys hain, khaali values ke saath.
  await db.insert("messages", [
    {
      conversation_id: p.conversationId,
      role: "user",
      content: p.userMessage,
      provider: null,
      model: null,
      input_tokens: 0,
      output_tokens: 0,
      finish_reason: null,
      request_id: p.traceId,
    },
    {
      conversation_id: p.conversationId,
      role: "assistant",
      content: p.reply,
      provider: p.provider,
      model: p.model,
      input_tokens: p.inputTokens,
      output_tokens: p.outputTokens,
      finish_reason: p.finishReason,
      request_id: p.traceId,
    },
  ]);
  await db.update("conversations", `id=eq.${p.conversationId}`, {
    updated_at: new Date().toISOString(),
  });
}

// Sahayak kaam (memory, project, live search, Gmail/app). Fail ho to chat ruki nahi; khaali/null se aage.
// Log mein sirf label aur error ka naam, message ka chhota hissa. User ka sawal kabhi nahi.
async function optionalStep<T>(
  label: string,
  traceId: string,
  run: () => Promise<T>,
  fallback: T,
): Promise<T> {
  try {
    return await run();
  } catch (err) {
    console.error(
      JSON.stringify({
        event: "optional_step_failed",
        step: label,
        request_id: traceId,
        name: err instanceof Error ? err.name : typeof err,
        message: err instanceof Error ? err.message.slice(0, 160) : String(err).slice(0, 160),
      }),
    );
    return fallback;
  }
}

// Log mein sirf event, code aur request id. Message, prompt ya token kabhi nahi.
function logFailure(event: string, requestId: string): (err: unknown) => void {
  return (err: unknown): void => {
    const code = err instanceof ApiError ? err.code : "internal";
    console.error(JSON.stringify({ event, code, request_id: requestId }));
  };
}

// Model chalata hai aur stream karta hai. Dono tarah ke callers ke liye ek hi jagah.
async function runChat(run: ChatRun): Promise<Response> {
  const { env, config, db, execCtx, request, traceId, inputEstimate } = run;
  const messages = run.messages;
  const owner = run.owner;

  // 4. Budget (100% par free users band). Chat ke liye cheap model bhi yahin tay hota hai.
  const budget = await assertBudget(env, db, config, {
    feature: "chat",
    isFreePlan: run.isFreePlan,
  });

  // Nayi conversation: provider call se pehle bana do, taaki reply ka sahi id mile.
  const conversationId = owner ? await owner.resolveConversation() : null;

  // 4b. Chat ki 5 ghante ki seema (plan ke hisaab se) + daily token seema (assertWithinDailyQuota). Chat aur live search dono mufat hain.
  if (owner) await assertChatAllowance(db, owner.userId);

  // 5. Model chunav. Yahin provider ka pehla chunk tak wait hota hai.
  // Search wala raasta model search khatam hone ke baad chunta hai (stream ke andar); baaki pehle wala tareeka.
  const routeNow = (msgs: ChatMessage[]) =>
    routeChat(env, db, {
      planName: run.planName,
      budget,
      hindi: run.hindi,
      preferTier: "standard",
      request: {
        messages: withFinalLanguageRule(msgs, run.replyLanguage),
        maxOutputTokens: run.maxOutputTokens,
        signal: request.signal,
      },
    });
  const early = run.prepare === undefined ? await routeNow(messages) : null;

  // 6. Stream
  const response = createSseResponse(async (send) => {
    await send({ event: "status", data: { stage: "thinking" } });
    let streamMessages = messages;
    let estimate = inputEstimate;
    if (run.prepare !== undefined) {
      const prepared = await run.prepare(() => send({ event: "status", data: { stage: "searching" } }));
      streamMessages = prepared.messages;
      estimate = prepared.inputEstimate;
      Object.assign(run.live, prepared.live);
    }
    if (run.live.requested) {
      await send({ event: "live", data: { found: run.live.found, sources: run.live.sources } });
    }
    const routed = early ?? (await routeNow(streamMessages));
    let reply = "";
    // Agent ka naam jawab ke upar (saved jawab mein bhi rahe, history reload par bhi dikhe).
    if (run.agentLabel !== null) {
      const head = `🤖 ${run.agentLabel}\n\n`;
      reply += head;
      await send({ event: "delta", data: { text: head } });
    }
    let finishReason: "stop" | "length" | "error" = "stop";
    let providerInput = 0;
    let providerOutput = 0;

    for await (const chunk of routed.stream) {
      if (request.signal.aborted) break;
      if (chunk.type === "text") {
        reply += chunk.text;
        await send({ event: "delta", data: { text: chunk.text } });
      } else {
        finishReason = chunk.finishReason;
        providerInput = chunk.inputTokens;
        providerOutput = chunk.outputTokens;
      }
    }

    // 8. Normalize. Provider ne token na bataye to estimate.
    const inputTokens = providerInput > 0 ? providerInput : estimate;
    const outputTokens = providerOutput > 0 ? providerOutput : approxTokens(reply);
    const costInr = estimateCostInr(routed.entry, inputTokens, outputTokens, USD_TO_INR);
    const aborted = request.signal.aborted;
    // Jitna jawab aaya woh save hota hai, chahe user ne beech mein roka ho (warna reload par sawal aur adhoora jawab dono gaayab).
    // Khaali jawab (koi text nahi) kabhi save nahi hota.
    const saveable = reply.length > 0;

    // 9 aur 10. Sirf logged-in user ka usage aur save. Guest ka kuch darj nahi hota.
    if (owner) {
      const usageWrite = recordUsage(db, {
        userId: owner.userId,
        usageRequestId: owner.usageRequestId,
        provider: routed.provider,
        model: routed.model,
        inputTokens,
        outputTokens,
        costInr,
      }).catch(logFailure("usage_write_failed", traceId));

      const saveWrite =
        saveable && conversationId !== null
          ? saveTurn(db, {
              conversationId,
              traceId,
              userMessage: run.userMessage,
              reply,
              provider: routed.provider,
              model: routed.model,
              inputTokens,
              outputTokens,
              finishReason: aborted ? "stopped" : finishReason,
            }).catch(logFailure("save_turn_failed", traceId))
          : Promise.resolve();

      // Chat aur live search ka koi credit nahi katta (product faisla).
      execCtx.waitUntil(Promise.all([usageWrite, saveWrite]));
    }

    if (aborted) return;

    // Provider ne error diya aur koi text nahi aaya: user ko clean error
    if (finishReason === "error" && reply.length === 0) {
      throw new ApiError("provider_unavailable");
    }

    await send({
      event: "done",
      data: {
        request_id: traceId,
        provider: routed.provider,
        model: routed.model,
        input_tokens: inputTokens,
        output_tokens: outputTokens,
        finish_reason: finishReason,
      },
    });
  }, traceId);

  if (conversationId !== null) {
    response.headers.set("X-Conversation-Id", conversationId);
  }
  return response;
}

// Planner ka fallback: error aaye to user ka sawal chat mein hi jaata hai.
async function planOrChat(
  env: Env,
  message: string,
  recent: ChatMessage[],
  signal: AbortSignal,
  traceId: string,
): Promise<Plan> {
  try {
    return (await planProject(env, message, signal, recent)).plan;
  } catch {
    console.error(JSON.stringify({ event: "planner_failed", request_id: traceId }));
    return { route: "chat", role: "general", steps: [] };
  }
}

const KIND_LABEL: Record<CreateKind, string> = {
  image: "तस्वीर",
  slides: "स्लाइड्स",
  website: "वेबसाइट",
  document: "दस्तावेज़",
  card: "कार्ड",
};

// Markdown mein title ke [ ] aur new line hatate hain, taaki link ya image toote nahi.
function fileMarkdown(kind: CreateKind, title: string, url: string, id: string): string {
  const safeTitle = title.replace(/[[\]\n\r]/g, " ").trim() || KIND_LABEL[kind];
  if (kind === "image" || kind === "card") return `![${safeTitle}](${url})`;
  // Website: chat mein live preview aur share ke liye stable link (signed link 1 ghante mein expire hota hai).
  if (kind === "website") return `[${safeTitle}](/api/app/${id})`;
  // Presentation: HTML hai, isliye sahi content-type wala stable link (signed link browser mein text dikhata tha).
  if (kind === "slides") return `[${safeTitle}](/api/slide/${id})`;
  return `[${KIND_LABEL[kind]} डाउनलोड करें: ${safeTitle}](${url})`;
}

interface ReadyFile {
  id: string;
  kind: CreateKind;
  title: string;
  mime_type: string | null;
  size_bytes: number | null;
  download_url: string;
}

// Jo kaam ready hue, unke signed download link (1 ghanta chalte hain).
async function readyFiles(env: Env, outcomes: readonly StepOutcome[]): Promise<ReadyFile[]> {
  const files: ReadyFile[] = [];
  for (const o of outcomes) {
    if (o.status !== "ready" || o.fileId === null || o.storagePath === null) continue;
    files.push({
      id: o.fileId,
      kind: o.kind,
      title: o.title,
      mime_type: o.mimeType,
      size_bytes: o.sizeBytes,
      download_url: await signedDownloadUrl(env, o.storagePath),
    });
  }
  return files;
}

// Code (provider_unavailable) user ko nahi dikhate: saaf wajah aur kya karein.
export function failureReason(code: string | null | undefined): string {
  switch (code) {
    case "provider_unavailable":
      return "नहीं बन सका। बनाने वाली सेवा अभी व्यस्त है, थोड़ी देर बाद फिर कोशिश करें।";
    case "invalid_request":
      return "नहीं बन सका। विवरण थोड़ा बदलकर फिर लिखें।";
    case "insufficient_credits":
    case "credits_exhausted":
      return "नहीं बन सका। क्रेडिट कम हैं।";
    default:
      return "नहीं बन सका। फिर से कोशिश करें।";
  }
}

// Saved jawab mein link nahi jaate (link 1 ghante mein expire hote hain). Sirf kaam ka saar.
function summaryText(outcomes: readonly StepOutcome[], allDone: boolean): string {
  const header = allDone ? "आपका काम तैयार है:" : "काम पूरा नहीं हो सका। जितना बना, वो नीचे है:";
  const lines = outcomes.map((o) =>
    o.status === "ready"
      ? `✅ ${KIND_LABEL[o.kind]}: ${o.title}`
      : `❌ ${KIND_LABEL[o.kind]}: ${failureReason(o.errorCode)}`,
  );
  return [header, ...lines].join("\n");
}

// Orchestrator ka rasta: kaam chalao, file banao, aur chat mein saar aur download link do.
// Image/banane wale route ke liye conversation. Client ki bheji ID sirf tab, jab wo isi user ki ho;
// warna (purani ya delete ho chuki chat) naya conversation, taaki jawab sidebar mein save ho.
async function conversationForCreate(db: SupabaseClient, userId: string, body: ChatBody): Promise<string> {
  if (body.conversationId !== null) {
    const rows = await db.select<{ id: string }>(
      "conversations",
      `id=eq.${body.conversationId}&user_id=eq.${userId}&select=id`,
    );
    if (rows.length > 0) return body.conversationId;
  }
  return createConversation(db, userId, body.message, body.agentId);
}

async function handleCreateRoute(
  request: Request,
  env: Env,
  config: Config,
  db: SupabaseClient,
  user: AuthUser,
  userCtx: UserContext,
  body: ChatBody,
  plan: Plan,
  traceId: string,
  execCtx: ExecutionContext,
): Promise<Response> {
  // Conversation: history on ho to naya ya wahi jo user ne bheja (ownership pehle check ho chuki hai).
  const conversationId = userCtx.historyEnabled
    ? await conversationForCreate(db, user.id, body)
    : null;

  const response = createSseResponse(async (send) => {
    await send({ event: "delta", data: { text: "योजना बन गई। काम शुरू कर रहा हूँ…\n" } });

    const run = await runProjectNow(env, config, db, userCtx, body.message, plan, request.signal, execCtx);
    const summary = summaryText(run.outcomes, run.status === "done");
    const files = await readyFiles(env, run.outcomes);

    // Tasveer chat mein dikhti hai (markdown image). Baaki files ka sirf label wala link, bina lamba URL dikhaye.
    const links =
      files.length === 0
        ? ""
        : "\n\n" + files.map((f) => fileMarkdown(f.kind, f.title, f.download_url, f.id)).join("\n\n");
    await send({ event: "delta", data: { text: `\n${summary}${links}` } });

    // Website ka link (/api/app/<id>) stable hai, isliye saved jawab mein bhi rehta hai: reload ke baad preview wapas dikhe.
    const savedAppLinks = files
      .filter((f) => f.kind === "website")
      .map((f) => fileMarkdown(f.kind, f.title, f.download_url, f.id))
      .join("\n\n");
    // Tasveer ka stable path saved jawab mein: signed link expire hone ke baad bhi reload par tasveer dikhe.
    const savedImages = files
      .filter((f) => f.kind === "image" || f.kind === "card")
      .map((f) => fileMarkdown(f.kind, f.title, `/api/create/${f.id}/image`, f.id))
      .join("\n\n");
    const savedParts = [summary, savedAppLinks, savedImages].filter((p) => p.length > 0);
    const savedReply = savedParts.join("\n\n");

    if (conversationId !== null) {
      execCtx.waitUntil(
        saveTurn(db, {
          conversationId,
          traceId,
          userMessage: body.message,
          reply: savedReply,
          provider: "groq",
          model: CREATE_TEXT_MODEL,
          inputTokens: 0,
          outputTokens: 0,
          finishReason: "stop",
        }).catch(logFailure("save_turn_failed", traceId)),
      );
    }

    // Idempotency ke liye ek usage row: same Idempotency-Key par dobara kaam nahi chalega.
    const usageRequestId = `${user.id}:${readIdempotencyKey(request) ?? traceId}`;
    execCtx.waitUntil(
      recordUsage(db, {
        userId: user.id,
        usageRequestId,
        provider: "groq",
        model: CREATE_TEXT_MODEL,
        inputTokens: 0,
        outputTokens: 0,
        costInr: 0,
      }).catch(logFailure("usage_write_failed", traceId)),
    );

    await send({
      event: "done",
      data: {
        request_id: traceId,
        provider: "groq",
        model: CREATE_TEXT_MODEL,
        input_tokens: 0,
        output_tokens: 0,
        finish_reason: "stop",
      },
    });
  }, traceId);

  if (conversationId !== null) {
    response.headers.set("X-Conversation-Id", conversationId);
  }
  return response;
}

// Logged-in user ka poora flow.
async function handleUserChat(
  request: Request,
  env: Env,
  config: Config,
  db: SupabaseClient,
  user: AuthUser,
  body: ChatBody,
  traceId: string,
  execCtx: ExecutionContext,
): Promise<Response> {
  // 3. Plan aur usage DB se (client se nahi)
  const userCtx = await loadUserContext(db, user);
  const idemKey = readIdempotencyKey(request);
  const usageRequestId = `${user.id}:${idemKey ?? traceId}`;

  if (!userCtx.historyEnabled && body.conversationId !== null) {
    throw invalid("इतिहास बंद है, इसलिए बातचीत ID नहीं चल सकती।");
  }

  if (await usageExists(db, usageRequestId)) {
    throw invalid("यह अनुरोध पहले ही हो चुका है।");
  }

  // Pichhla context: history on ho to DB se, warna client ki history
  let priorMessages: ChatMessage[] = body.history;
  if (userCtx.historyEnabled) {
    if (body.conversationId !== null) {
      await assertOwnsConversation(db, user.id, body.conversationId);
      priorMessages = await loadStoredHistory(db, body.conversationId);
    } else {
      priorMessages = [];
    }
  }

  // Yaad rakhwana: "याद रखो: ..." likhne par ye baat user ki yaadon mein jaati hai (sirf memory on ho to).
  const remembered = parseRememberCommand(body.message);
  if (remembered !== null) {
    if (!userCtx.memoryEnabled) throw invalid("याददाश्त बंद है। सेटिंग्स में चालू करें।");
    if (remembered.length > 0) {
      const saved = await addMemory(db, user.id, remembered);
      if (!saved) throw invalid(`आप ज़्यादा से ज़्यादा ${MEMORY_MAX_ITEMS} बातें सहेज सकते हैं। कुछ हटाएँ।`);
    }
  }

  // Orchestrator: planner tay karta hai ki ye baatcheet hai ya kuch banana hai.
  // Agent chuna ho to hamesha agent ke saath baatcheet: project/doc ka planner agent ke nirdesh nahi leta.
  const plan: Plan = body.skipPlan || body.agentId !== null
    ? { route: "chat", role: "general", steps: [] }
    : pdfIntentPlan(body.message, priorMessages) ??
      (await planOrChat(env, body.message, priorMessages, request.signal, traceId));

  if (plan.route === "create") {
    return handleCreateRoute(request, env, config, db, user, userCtx, body, plan, traceId, execCtx);
  }

  // Agent chuna ho to uske nirdesh aur uske chune apps. Agent na mile to koi app nahi (surakshit taraf).
  let agentInstructions: string | null = null;
  let agentLabel: string | null = null;
  let allowedApps: string[] | null = null;
  let tutorAgent = false;
  // Files ka istemaal us agent ki id se: apna agent, ya dost ko mila live agent (owner ki files).
  let knowledgeAgentId: string | null = null;
  // Agent ki pakki bhasha (auto nahi ho to). Auto par null: web ki bheji ya message se pehchaan chalegi.
  let agentFixedLang: "hi" | "hinglish" | "en" | null = null;
  if (body.agentId !== null) {
    const agents = await listCustomAgents(db, user.id);
    const agent = agents.find((a) => a.id === body.agentId) ?? null;
    // Apna nahi to live-shared agent dekho (sirf jab user us link ka member ho). Apps kabhi nahi milte.
    const liveOwner = agent === null
      ? await optionalStep("live_agent", traceId, () => loadLiveAgentForUser(db, user.id, body.agentId!), null)
      : null;
    const source = agent ?? liveOwner;
    agentFixedLang = source && source.language !== "auto" ? source.language : null;
    knowledgeAgentId = source?.id ?? null;
    allowedApps = agent?.apps ?? [];
    agentInstructions = source?.instructions ?? null;
    tutorAgent = isTutorAgentName(source?.name);
    agentLabel = source?.name ?? null;
  }

  // Gmail jude ho to email ka kaam pehle (tool call). Tool na chune to normal chat chalti hai.
  if (!body.skipPlan) {
    // Gmail ab alag raaste se nahi chalta: sab apps (Gmail bhi) ek hi general app-agent se chalte hain.
    const appReply = await optionalStep("mcp", traceId, () =>
      tryMcpTurn(env, db, user.id, body.message, traceId, allowedApps), null);
    if (appReply !== null) return appReply;
  }

  // Mode "general" (default) ho to planner ka role lete hain. Chip se chuna role wahi rehta hai.
  // Tutor naam wale agent par हमेशा कॉलेज ट्यूटर वाले नियम (और खबर बंद), चाहे chip कुछ भी हो।
  const mode: ChatMode = tutorAgent ? "tutor" : body.mode === "general" ? plan.role : body.mode;
  // Jawab ki bhasha: web jo bheje (user ka pakka chunav ya auto pehchan) wahi; na bheje to message se, warna settings.
  // Agent ki bhasha pakki ho (hi / hinglish / en) to wahi; "auto" ho to web ki bheji bhasha, phir message se pehchaan.
  const replyLang = agentFixedLang ?? body.language ?? detectReplyLanguage(body.message) ?? userCtx.language;
  let messages = buildMessages(replyLang, mode, priorMessages, body.message);
  if (agentInstructions !== null) messages = withAgentInstructions(messages, agentInstructions);
  // Memory on ho to सहेजी बातें system message में जाती हैं। बंद हो तो कुछ नहीं जाता।
  if (userCtx.memoryEnabled) {
    const memories = await optionalStep("memory", traceId, () =>
      loadMemories(db, user.id, MEMORY_CONTEXT_ITEMS), []);
    messages = withMemoryContext(messages, memories);
  }
  // Agent ki apni fileon se sawal ke milte hisse (sirf wahi agent jo is user ka hai).
  if (knowledgeAgentId !== null) {
    const agentIndex = await optionalStep("agent_index", traceId, () => loadAgentIndexChunks(db, knowledgeAgentId!), []);
    const agentKnowledge = await optionalStep("agent_knowledge", traceId, () => searchAgentKnowledge(db, knowledgeAgentId!, body.message), []);
    messages = withKnowledgeContext(messages, mergeKnowledgeChunks(agentIndex, agentKnowledge));
  }
  // Team mein ho to sangathan ki saajhi fileon se sirf sawal se milte hisse (chunks).
  const teamOrgId = await optionalStep("org", traceId, () => loadOrgIdForUser(db, user.id), null);
  if (teamOrgId !== null) {
    const knowledge = await optionalStep("knowledge", traceId, () => searchOrgKnowledge(db, teamOrgId, body.message), []);
    messages = withKnowledgeContext(messages, knowledge);
  }
  // Chat kisi project mein ho to us project ke nirdesh.
  if (userCtx.historyEnabled && body.conversationId !== null) {
    const convId = body.conversationId;
    const instructions = await optionalStep("project", traceId, () =>
      loadConversationInstructions(db, user.id, convId), null);
    if (instructions !== null) messages = withProjectInstructions(messages, instructions);
  }
  // Live search: taaza jaankari wale sawal (aaj ka bhaav, train, hotel, khabar) par apne-aap.
  // Bina koi button ke. Nateeja mile to hi ⚡ extra kategta hai. Ye kaam stream ke andar chalta hai (status dikhane ke liye).
  // Pehle keyword se pakda, warna model khud judge karta hai (stream ke andar, status dikhane ke liye).
  const keywordLive = needsLiveInfo(body.message);
  const baseMessages = messages;

  // 4. Daily token quota (base estimate; live jawab ke baad estimate stream mein badal jaata hai)
  assertWithinDailyQuota(userCtx, estimateInput(baseMessages) + userCtx.plan.maxOutputTokens);

  const prepare = async (notifySearching: () => Promise<void>) => {
    let msgs = baseMessages;
    const live: { requested: boolean; found: boolean; sources: LiveSource[] } = { requested: false, found: false, sources: [] };
    const wantsSearch = keywordLive || (await needsWebSearch(env, body.message, request.signal));
    if (!wantsSearch) return { messages: msgs, inputEstimate: estimateInput(msgs), live };
    live.requested = true;
    await notifySearching();
    const answer = await optionalStep("live", traceId, () =>
      fetchLiveAnswer(env, body.message, request.signal, "advanced"), null);
    if (answer !== null) {
      msgs = withLiveContext(msgs, answer, true);
      live.found = true;
      live.sources = answer.sources;
    }
    // Khabar RAG: taaza/yojana wale sawal par apni khabar-soochi se milti-julti khabren bhi.
    if (newsAllowedFor(mode)) {
      const hits = await optionalStep("news", traceId, () => retrieveNews(env, db, body.message), []);
      msgs = withNewsContext(msgs, hits, todayIst());
    }
    return { messages: msgs, inputEstimate: estimateInput(msgs), live };
  };

  return runChat({
    env,
    config,
    db,
    execCtx,
    request,
    traceId,
    userMessage: body.message,
    messages: baseMessages,
    inputEstimate: estimateInput(baseMessages),
    prepare,
    planName: userCtx.plan.plan,
    maxOutputTokens: userCtx.plan.maxOutputTokens,
    hindi: replyLang !== "en",
    replyLanguage: replyLang,
    agentLabel,
    isFreePlan: userCtx.plan.plan === "free",
    live: { requested: false, found: false, sources: [] },
    owner: {
      userId: user.id,
      usageRequestId,
      resolveConversation: async () => {
        if (!userCtx.historyEnabled) return null;
        if (body.conversationId !== null) return body.conversationId;
        return createConversation(db, user.id, body.message, body.agentId);
      },
    },
  });
}

// Guest ka flow: login nahi, limited messages, kuch save nahi.
async function handleGuestChat(
  request: Request,
  env: Env,
  config: Config,
  db: SupabaseClient,
  guest: GuestIdentity,
  body: ChatBody,
  traceId: string,
  execCtx: ExecutionContext,
): Promise<Response> {
  if (body.conversationId !== null) {
    throw invalid("मेहमान मोड में बातचीत सेव नहीं होती। लॉग-इन करें।");
  }
  // Shared agent (bina login): sirf public link. Guest path mein apps ke tools hi nahi hote.
  const sharedAgent = body.agentToken !== null ? await guestSharedAgent(db, body.agentToken) : null;

  // Guest ka message limit pehle lagta hai, taaki limit ke baad koi kaam na ho.
  await reserveGuestMessage(env, guest);

  const mode =
    body.mode === "general" ? await detectAutoRole(env, body.message, request.signal) : body.mode;
  const builtMessages = buildMessages(body.language ?? GUEST_LANGUAGE, mode, body.history, body.message);
  const messages = sharedAgent === null ? builtMessages : withAgentNirdesh(builtMessages, sharedAgent.instructions);
  const inputEstimate = estimateInput(messages);

  // Guest ke liye live search nahi (khoj ka kharcha sirf logged-in user par).
  return runChat({
    live: { requested: false, found: false, sources: [] },
    env,
    config,
    db,
    execCtx,
    request,
    traceId,
    userMessage: body.message,
    messages,
    inputEstimate,
    planName: GUEST_PLAN,
    maxOutputTokens: GUEST_MAX_OUTPUT_TOKENS,
    hindi: (body.language ?? GUEST_LANGUAGE) !== "en",
    replyLanguage: body.language ?? GUEST_LANGUAGE,
    agentLabel: sharedAgent?.name ?? null,
    isFreePlan: true,
    owner: null,
  });
}

export async function handleChat(
  request: Request,
  env: Env,
  execCtx: ExecutionContext,
): Promise<Response> {
  const traceId = crypto.randomUUID();

  try {
    if (request.method !== "POST") throw invalid();

    const config = loadConfig(env);
    assertSecretsPresent(env);

    // 1. Shape validate (pehle, taaki galat request limit na kharche)
    const body = await parseBody(request);

    // 2. Pehchan: user ya guest
    const caller = await resolveCaller(request, env);
    const db = createSupabase(env);

    if (caller.kind === "guest") {
      return await handleGuestChat(request, env, config, db, caller.guest, body, traceId, execCtx);
    }
    return await handleUserChat(request, env, config, db, caller.user, body, traceId, execCtx);
  } catch (err) {
    logFailure("chat_request_failed", traceId)(err);
    return toErrorResponse(err, traceId);
  }
}