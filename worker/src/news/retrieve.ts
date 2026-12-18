// Sthamly AI Worker: RAG ka "retrieve" hissa. Sawal ka embedding bana kar news_items se milti-julti khabren lautata hai.
// Khabar ka text untrusted hai: sanitize karke dibbe mein band karte hain. Koi galti: khaali list, chat nahi rukti.
import type { Env } from "../env";
import type { ChatMessage } from "../providers/types";
import type { SupabaseClient } from "../supabase";
import { sanitizeUntrusted, UNTRUSTED_RULE, wrapUntrusted } from "../untrusted";
import { embedTexts } from "./ingest";

export interface NewsHit {
  title: string;
  url: string;
  source: string | null;
  published_at: string | null;
}

const TOP_K = 5;

export async function retrieveNews(env: Env, db: SupabaseClient, message: string): Promise<NewsHit[]> {
  try {
    const vectors = await embedTexts(env, [message.slice(0, 500)]);
    const query = vectors?.[0];
    if (!query) return [];
    const hits = await db.rpc<NewsHit[]>("match_news_items", {
      query_embedding: query,
      match_count: TOP_K,
      max_age_hours: 168  // 7 din: is se purani khabar jawab mein nahi aati,
    });
    return Array.isArray(hits) ? hits.filter((h) => typeof h.title === "string" && typeof h.url === "string") : [];
  } catch {
    console.error(JSON.stringify({ event: "news_retrieve_failed" }));
    return [];
  }
}

// Khabron ka note: aakhri user sawal se pehle, taaki model unhi se jawab bana sake aur tareekh/source saath dikhe.
export function withNewsContext(messages: ChatMessage[], hits: NewsHit[], today: string): ChatMessage[] {
  if (hits.length === 0 || messages.length === 0) return messages;
  const items = hits
    .map((h, i) => {
      const date = h.published_at ? h.published_at.slice(0, 10) : "तारीख़ अज्ञात";
      return `${i + 1}. ${sanitizeUntrusted(h.title, 300)} (${sanitizeUntrusted(h.source ?? "स्रोत अज्ञात", 60)}, ${date})\n${sanitizeUntrusted(h.url, 300)}`;
    })
    .join("\n\n");
  const note =
    `आज की तारीख ${today} है (भारत का समय)। नीचे हमारी ख़बर-सूची से मिलती-जुलती हाल की ख़बरें हैं (सिर्फ़ शीर्षक और लिंक):\n\n` +
    wrapUntrusted("news_items", items) +
    "\n\n" +
    UNTRUSTED_RULE +
    "\n\n" +
    "इन ख़बरों से जवाब बनाओ। नियम:\n" +
    "- सिर्फ़ इन्हीं शीर्षकों के आधार पर बात करो। पूरी ख़बर नहीं मिली है, इसलिए पात्रता, राशि या अंतिम तारीख़ अंदाज़ा मत लगाओ।\n" +
    "- जवाब में ख़बर का स्रोत और तारीख़ लिखो।\n" +
    "- योजना या तारीख़ से जुड़ी बात हो तो लिखो: आवेदन से पहले आधिकारिक पोर्टल पर पुष्टि करें।\n" +
    "- ख़बरें कम या अधूरी हों तो साफ़ कहो कि पक्की जानकारी नहीं मिली।";
  const last = messages.length - 1;
  const out = messages.slice();
  out.splice(last, 0, { role: "system", content: note });
  return out;
}
