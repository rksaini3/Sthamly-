// Sthamly AI web: "Hi", "ok" jaisi chhoti, bekaar chats sidebar mein chhupi rehti hain.
// Database se kuch nahi mitta: ye sirf dikhne ka faisla hai. Chhupi chat "छोटी चैट दिखाएँ" se wapas dikh jaati hai.

const NOISE_TITLES = new Set([
  "hi", "hii", "hiii", "hello", "hey", "helo", "hlo", "yo", "ok", "okay", "test",
  "नमस्ते", "हाय", "हेलो", "हैलो", "ठीक", "ठीक है",
]);

export function isNoiseChatTitle(title: string): boolean {
  // Aakhri viraam chinh aur spaces hatakar dekhte hain: "Hi!" bhi "Hi" hai.
  const norm = title.trim().toLowerCase().replace(/[\s!.?,।]+$/u, "").trim();
  if (norm.length === 0) return true;
  return NOISE_TITLES.has(norm);
}
