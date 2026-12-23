// Sthamly worker: user ke message ki bhasha se jawab ki bhasha. Hindi (Devanagari) ya saaf English ho to wahi;
// Hinglish (Roman Hindi) ya samajh na aaye to null (settings wali bhasha chalegi).

const HINGLISH_WORDS = new Set([
  "mein", "ke", "ki", "ka", "hai", "hain", "liye", "aur", "se", "ko", "kya", "kaise", "kar", "karo", "kro",
  "kr", "de", "dena", "bnao", "banao", "batao", "bta", "btao", "nhi", "nahi", "hu", "hun", "ho", "tum",
  "aap", "yeh", "ye", "wo", "woh", "chahiye", "rha", "rahe", "raha", "wala", "wali", "kuch", "sab", "abhi", "bhi",
  "toh", "par", "pe", "ek", "mujhe", "hum", "humara", "apna", "apni", "lo", "lagao", "jaise", "wale",
]);

const ENGLISH_WORDS = new Set([
  "the", "and", "for", "with", "what", "how", "is", "are", "to", "of", "in", "on", "can", "you", "me", "my", "your",
  "write", "make", "give", "explain", "about", "under", "should", "would", "please", "help", "need", "list",
  "this", "that", "from", "an", "a", "be", "it", "do", "does", "where", "when", "why", "which", "who",
]);

export function detectReplyLanguage(message: string): "hi" | "en" | null {
  if (/[\u0900-\u097F]/.test(message)) return "hi";
  const words = message.toLowerCase().match(/[a-z]+/g) ?? [];
  if (words.length < 3) return null;
  let hinglish = 0;
  let english = 0;
  for (const w of words) {
    if (HINGLISH_WORDS.has(w)) hinglish += 1;
    else if (ENGLISH_WORDS.has(w)) english += 1;
  }
  if (hinglish > 0) return null;
  return english >= 2 ? "en" : null;
}
