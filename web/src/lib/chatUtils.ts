// Sthamly AI web: chat screen ke pure helpers aur types. Koi React state nahi, isliye alag file mein rakhe hain.
// ChatPage (pages/ChatPage.tsx) yahan se import karta hai. Yahan se koi component nahi banta.

import type { LiveSource, StoredMessage } from "../api/client";
import type { ImageIntent } from "../api/imageChat";
import type { MessageAttachment } from "../components/ChatMedia";
import { ApiClientError } from "../api/client";
import type { ModeKey } from "./modes";

export const CONVERSATION_PAGE = 30;
export const HISTORY_LIMIT = 20;
export const MAX_INPUT_CHARS = 4000;
export const TITLE_CHARS = 40;

// Worker (guest.ts) ki limit se same rakhein. Ye sirf screen par dikhane aur pehle rokne ke liye hai.
// Asli limit Worker lagata hai, isliye browser mein counter badalne se limit nahi tootti.
export const GUEST_MESSAGES_PER_DAY = 3;
export const GUEST_USAGE_KEY = "sthamly_guest_usage";

// Jawab se theek pehle wale user ka sawal. Nahi mila to "" (engine notes aur ⋮ menu isi par chalte hain).
export function precedingUserText(list: readonly DisplayMessage[], m: DisplayMessage): string {
  const idx = list.indexOf(m);
  for (let i = idx - 1; i >= 0; i--) {
    const prev = list[i];
    if (prev !== undefined && prev.role === "user") return prev.content;
  }
  return "";
}

// Tasveer banne ke baad agle kadam ke suggestion.
export function imageFollowUps(src: string): FollowUp[] {
  return [
    {
      label: "बैकग्राउंड हटाओ",
      text: "इस तस्वीर का बैकग्राउंड हटाओ। मुख्य चीज़ को जैसा है वैसा रखो, और बैकग्राउंड को साफ़ सफ़ेद कर दो।",
      intent: "remove_bg",
      src,
    },
    { label: "और बेहतर बनाओ", text: "इस तस्वीर को और बेहतर बनाओ।", intent: "edit", src },
    { label: "रंग बदलो", text: "इस तस्वीर के रंग बदल दो, बनावट वैसी ही रहे।", intent: "edit", src },
  ];
}

// Tasveer ke sawal ke jawab ke baad ke suggestion: nayi tasveer, ya aur vistaar se jawab.
export function askFollowUps(src: string): FollowUp[] {
  return [
    { label: "इसकी नई तस्वीर बनाओ", text: "इस तस्वीर जैसी एक नई तस्वीर बनाओ।", intent: "edit", src },
    { label: "और विस्तार से बताओ", text: "इस तस्वीर के बारे में और विस्तार से बताओ।", intent: "ask", src },
  ];
}

// Suggestion: src = tasveer ka link/data, text = user ka sawal (wrap mode hint sendAttachment karta hai).
export interface FollowUp {
  label: string;
  text: string;
  intent: ImageIntent;
  src: string;
}

export type ConfirmState = "pending" | "sending" | "sent" | "cancelled" | "failed";

export interface DisplayMessage {
  key: string;
  role: "user" | "assistant";
  content: string;
  pending?: boolean;
  stopped?: boolean;
  // User ne jo tasveer ya PDF bheji (sirf dikhane ke liye).
  attachment?: MessageAttachment;
  // AI ne jo tasveer banayi (signed link).
  image?: string;
  // Banne ke dauran dikhne wali status line (sirf pending sandesh mein).
  status?: string;
  // Pending sandesh ka shuru hone ka samay aur andaaza (ms). Progress % isi se banta hai.
  startedAt?: number;
  estimateMs?: number;
  // Tasveer ke baad agle kadam ke suggestion buttons (chat mein hi, click par apne-aap chalte hain).
  followUps?: FollowUp[];
  // Jawab ke neeche tap karne layak agla sawal (sirf tap, koi likhna nahi).
  nextChips?: Array<{ label: string; text: string }>;
  // 🔍 Live search: maanga gaya tha? mila? aur kaun se स्रोत.
  // Gmail draft ki pushti ka card (ek hi baar confirm/cancel ho sakta hai).
  confirm?: import("../api/client").ConfirmRequest;
  confirmState?: ConfirmState;
  confirmNote?: string;
  liveRequested?: boolean;
  liveFound?: boolean;
  sources?: LiveSource[];
}

// Role (mode) ke hisaab se tasveer aur PDF ke prompt mein chhota sandarbh.
export const MODE_HINT: Record<ModeKey, string> = {
  general: "",
  shop: "दुकान के प्रचार के लिए साफ़, आकर्षक और सही लगने वाला बनाओ। ",
  study: "पढ़ाई के लिए साफ़, सीधा और आसानी से समझ आने वाला रखो। ",
  legal: "सरकारी या कानूनी कागज़ जैसा साफ़, सादा और व्यवस्थित रखो। ",
  creator: "सोशल मीडिया के लिए आकर्षक और ध्यान खींचने वाला बनाओ। ",
  govt: "सरकारी काम के लिए सही, सादा और आधिकारिक स्रोत से जाँचने लायक जवाब दो। ",
  tutor: "कॉलेज के सवाल पर पूरा जवाब मत लिखो; कॉन्सेप्ट और स्टेप समझाओ। ",
  farmer: "किसान के लिए सादी हिंदी और खेत के छोटे कदम दो। भाव और मौसम आधिकारिक स्रोत से जाँचने लायक रखो। ",
};

export interface GuestUsage {
  day: string;
  count: number;
}

export function isAbort(err: unknown): boolean {
  return err instanceof DOMException && err.name === "AbortError";
}

export function errorText(err: unknown): string {
  if (err instanceof ApiClientError) return err.message;
  // Raw message kabhi nahi; sirf error ka prakaar (jaise TypeError), taaki sahi kaaran pakdne mein madad ho.
  const kind = err instanceof Error ? err.name : "unknown";
  return `कुछ गड़बड़ हो गई (${kind})। दोबारा कोशिश करें।`;
}

export function toDisplay(m: StoredMessage): DisplayMessage {
  return {
    key: m.id,
    role: m.role === "assistant" ? "assistant" : "user",
    content: m.content,
  };
}

export function titleFrom(text: string): string {
  return Array.from(text.trim()).slice(0, TITLE_CHARS).join("");
}

// Aaj ka UTC din, jaise 2026-11-19. Worker ke din se match karta hai.
export function utcDay(): string {
  return new Date().toISOString().slice(0, 10);
}

export function isGuestUsage(value: unknown): value is GuestUsage {
  if (typeof value !== "object" || value === null) return false;
  const v = value as Record<string, unknown>;
  return typeof v.day === "string" && typeof v.count === "number";
}

// Storage band ho to memory mein rakhte hain, taaki ek session mein count na bhoole.
let memoryGuestUsage: GuestUsage | null = null;

// Guest ne aaj kitne messages bheje (is device par).
export function readGuestCount(): number {
  const today = utcDay();
  try {
    const raw = window.localStorage.getItem(GUEST_USAGE_KEY);
    if (raw === null) return 0;
    const parsed: unknown = JSON.parse(raw);
    return isGuestUsage(parsed) && parsed.day === today ? parsed.count : 0;
  } catch {
    return memoryGuestUsage !== null && memoryGuestUsage.day === today
      ? memoryGuestUsage.count
      : 0;
  }
}

export function writeGuestCount(count: number): void {
  const value: GuestUsage = { day: utcDay(), count };
  memoryGuestUsage = value;
  try {
    window.localStorage.setItem(GUEST_USAGE_KEY, JSON.stringify(value));
  } catch {
    // Storage nahi chal rahi: memory mein count already hai.
  }
}

// Pichli tasveer par badlaav ya sawal ke shabd. Inhe dekh kar follow-up tasveer ke raaste jaata hai.
export const VISUAL_FOLLOWUP_RE =
  /बैकग्राउंड|background|back\s*ground|हटा|साफ़|साफ|सफ़ेद|सफेद|बदल|बनाओ|बना\s*दो|बना\s*दे|बनाइए|बनाइये|bnao|banao|bana\s*do|इस्तेमाल|istemal|use\s*case|scene|पोस्टर|poster|बेहतर|सुधार|change|edit|remove|जोड़|लगा|style/i;


// Lamba text jawab ke baad teen aam agle kaam. Tap karte hi wahi sandesh chat mein chala jaata hai.
export const NEXT_CHIPS: Array<{ label: string; text: string }> = [
  { label: "PDF बनाओ", text: "iska pdf bana do" },
  { label: "आसान समझाओ", text: "इसे और आसान भाषा में, एक मिसाल के साथ समझाओ" },
  { label: "5 सवाल बनाओ", text: "इस पर 5 अभ्यास सवाल बनाओ, जवाब बाद में बताना" },
];

// Sirf asli, lamba jawab par chips: error, card, live search wale sandesh par nahi.
export function chipsFor(content: string): Array<{ label: string; text: string }> | undefined {
  const t = content.trim();
  if (t.length < 120 || t.includes("[कोड:")) return undefined;
  return NEXT_CHIPS;
}
