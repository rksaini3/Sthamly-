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
import { planProject, type Plan } from "../orchestrator/planner";
import { runProjectNow, type StepOutcome } from "./project";
import { CREATE_TEXT_MODEL, type CreateKind } from "../creators";
import { routeChat } from "../providers/router";
import { estimateCostInr, type ChatMessage } from "../providers/types";
import { createSseResponse } from "../sse";
import { signedDownloadUrl } from "../storage";
import { createSupabase, type SupabaseClient } from "../supabase";
import { assertCredits, CREDITS_CHAT, spendCredits } from "../credits";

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
const GUEST_MAX_OUTPUT_TOKENS = 1024;
const GUEST_LANGUAGE: UserContext["language"] = "hi";

// Server-side system prompt. Client ise nahi bhej sakta.
const SYSTEM_PROMPTS: Record<UserContext["language"], string> = {
  hi: "आप Sthamly AI हैं, छोटे दुकानदारों और उद्यमियों के लिए एक सहायक। सरल हिंदी में, छोटे और साफ़ जवाब दें। जो न पता हो, साफ़ कहें, अंदाज़ा न लगाएँ।",
  hinglish:
    "You are Sthamly AI, an assistant for small shopkeepers and entrepreneurs. Reply in simple Hinglish (Hindi written in Roman script mixed with English). Keep answers short and clear. If you do not know something, say so; do not guess.",
  en: "You are Sthamly AI, an assistant for small shopkeepers and entrepreneurs. Reply in simple English. Keep answers short and clear. If you do not know something, say so; do not guess.",
};

// Role mode: web ke mode chip se aata hai. Ajnaat value aaye to 'general' maana jaata hai.
export const CHAT_MODES = ["general", "shop", "study", "legal", "creator"] as const;
export type ChatMode = (typeof CHAT_MODES)[number];

// Ye batata hai ki app kya-kya bana sakta hai, taaki model khud ko sirf text AI na kahe.
import { fetchLiveAnswer, needsLiveInfo, withLiveContext } from "../providers/web-grounding";

const CAPABILITY_NOTE =
  "Sthamly AI can also create images (posters, logos, product pictures), slides, one-page websites and documents. " +
  "When the user asks for one of these in chat, do not say you cannot make images. Briefly say you will make it, " +
  "and if the details are missing, ask for them in one short line (name, price, colours, language). " +
  "Never describe yourself only as a text-based AI.";

// Har mode ka chhota instruction. Base prompt (bhasha wala) ke baad jodta hai.
// General mode mein kuch nahi jodte, taaki purana behavior waisa hi rahe.
const MODE_HINTS: Record<ChatMode, string | null> = {
  general: null,
  shop:
    "The user is a small shopkeeper. Give practical, short answers for running a shop: offers, WhatsApp messages, simple bills, credit (udhaar) reminders. Keep wording polite and easy to copy-paste.",
  study:
    "The user is a student. Explain step by step in very simple words, with a short example. For quizzes, give MCQs with the correct answer and a one-line reason. Do not write long essays unless asked.",
  legal:
    "The user needs help with legal paperwork (notices, applications, complaint letters). Give a clear draft or explanation. Always end with a one-line note that this is not legal advice and the user should consult a lawyer before acting. Cite a law or section only if you are sure of it; otherwise say you are not sure.",
  creator:
    "The user is a content creator. Give short hooks, captions, hashtags as suggestions (not trend claims), thumbnail text and short video scripts (hook, main part, call to action). Keep it energetic and easy to read.",
};

interface ChatBody {
  message: string;
  conversationId: string | null;
  history: ChatMessage[];
  mode: ChatMode;
  // Bhasha