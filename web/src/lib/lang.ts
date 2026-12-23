// Sthamly AI web: bhasha ka chunav aur message se pehchan.
// Chunav teen hain: "auto" (default, hamesha yahi shuru), "hi", "en".
//   Auto: message ki bhasha se tay hota hai. Devanagari ho ya Roman Hindi shabd -> hi. Sirf English -> en.
//   hi ya en chuna ho to poora app (UI aur AI ka jawab) hamesha wahi bhasha mein.
//   Purana "hinglish" chunav ab auto mein badal jaata hai.
// Device par yaad rehta hai. Chunav aur bhasha dono ek hi jagah se chalte hain.

import type { SupportedLanguage } from "./languages";

export type LangChoice = "auto" | SupportedLanguage;

export const LANG_CHOICE_KEY = "sthamly_lang_choice";
export const DEFAULT_CHOICE: LangChoice = "auto";
// Shuruaat mein (abhi koi message nahi) bhasha hindi.
export const DEFAULT_AUTO_LANG: SupportedLanguage = "hi";

export function isLangChoice(value: unknown): value is LangChoice {
  return value === "auto" || value === "hi" || value === "en";
}

// Purana "hinglish" ya koi aur galat value aaye to auto.
function normalizeChoice(raw: string | null): LangChoice {
  return isLangChoice(raw) ? raw : DEFAULT_CHOICE;
}

export function readChoice(): LangChoice {
  try {
    return normalizeChoice(window.localStorage.getItem(LANG_CHOICE_KEY));
  } catch {
    return DEFAULT_CHOICE;
  }
}

export function writeChoice(choice: LangChoice): void {
  try {
    window.localStorage.setItem(LANG_CHOICE_KEY, choice);
  } catch {
    // Storage nahi chal rahi: is session mein chunav already lag chuka hai.
  }
}

// Roman (English akshar mein) mein aam Hindi shabd. Inse pata chalta hai ki wo Hinglish hai, English nahi.
const ROMAN_HINDI_WORDS = new Set([
  "kaise", "kya", "kyu", "kyun", "kab", "kitna", "kitni", "kitne", "hai", "hain", "ho", "hun",
  "mera", "meri", "mere", "mujhe", "aap", "tum", "tumhara", "apna", "apni", "nahi", "nahin",
  "karo", "kar", "karna", "kare", "bhai", "batao", "bata", "bhejo", "likho", "samjhao",
  "chahiye", "ka", "ki", "ke", "se", "ko", "aur", "yeh", "ye", "woh", "wo", "dukan", "paisa",
  "sahi", "theek", "accha", "achha", "dijiye", "bolo",
  "mein", "liye", "kro", "btao", "bnao", "nhi", "rha", "hu",
]);

// Message ki bhasha pehchanta hai. Bahut chhota ya samajh na aaye to null (pichhli bhasha chalegi).
export function detectLanguage(text: string): SupportedLanguage | null {
  const cleaned = text.replace(/https?:\/\/\S+/g, " ");
  const devanagari = (cleaned.match(/[ऀ-ॿ]/g) ?? []).length;
  const latinWords = cleaned.match(/[A-Za-z]+/g) ?? [];
  const latin = latinWords.reduce((sum, w) => sum + w.length, 0);

  if (devanagari + latin < 3) return null;
  // Hindi + English mix ko bhi hi maana jaata hai: app Hindi-first hai.
  if (devanagari > 0 && latin > 0) return "hi";
  if (devanagari > 0) return "hi";

  const hasRomanHindi = latinWords.some((w) => ROMAN_HINDI_WORDS.has(w.toLowerCase()));
  return hasRomanHindi ? "hi" : "en";
}

// AI ke jawab ki bhasha. Pakka chunav (hi/en) hamesha jeetta hai. Auto mein user ke likhne ka tareeka:
// Devanagari -> hi, Roman Hinglish -> hinglish, sirf English -> en.
export function replyLanguageFor(text: string, choice: LangChoice, uiLang: SupportedLanguage): SupportedLanguage | "hinglish" {
  if (choice !== "auto") return choice;
  const detected = detectLanguage(text);
  if (detected === null) return uiLang;
  if (detected === "hi" && !/[\u0900-\u097F]/.test(text)) return "hinglish";
  return detected;
}
