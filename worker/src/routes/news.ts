// Sthamly AI Worker: GET /api/news?topic=general|seller|farmer|financial&lang=hi|en
// Khula (login zaroori nahi). Topic allowlist se, user ka URL kabhi nahi chalta. 30 min KV cache.
// Kisan aur seller ki khabren BBC Hindi ki isi feed se keyword filter karke aati hain (Google News Cloudflare se nahi chalta).
import type { Env } from "../env";
import { ApiError, toErrorResponse } from "../errors";
import { parseRss, type NewsItem } from "../news/rss";

interface Feed {
  url: string;
  label: string;
  // Sirf in shabdon wali khabren. Na ho to feed ki sab khabren.
  keep?: RegExp;
  // Ye shabd wali khabren hatao (jaise apradh, raajneeti).
  drop?: RegExp;
}

// Bharosemand Hindi newsrooms ke RSS (seedhe feed URL). Har agent ko uski apni feeds, uske filter ke saath.
const AMAR_UJALA = "https://www.amarujala.com/rss/breaking-news.xml";
const NEWS18_NATION = "https://hindi.news18.com/rss/khabar/nation/nation.xml";
const TV9_HINDI = "https://www.tv9hindi.com/feed";
const AAJ_TAK = "https://www.aajtak.in/rssfeeds/?id=home";
const NBT = "https://navbharattimes.indiatimes.com/langapi/sitemap/gstandrssfeed.xml";
const BHASKAR_NATIONAL = "https://www.bhaskarhindi.com/rss/national";
const VR_FIN = "https://hindi.valueresearchonline.com/stories/type/143/trending/rss/";
const BT_BAZAAR = "https://bazaar.businesstoday.in/rssfeeds?id=home";
const MERI_KHETI = "https://www.merikheti.com/feed";
const CAREER_BHASKAR = "https://www.careerbhaskar.com/feed/";

// English feeds (jab app English mein ho). Hindi feeds ke saath cron mein nahi jaati, sirf home ke liye.
const HINDU_NATIONAL = "https://www.thehindu.com/news/national/feeder/default.rss";
const HINDU_HOME = "https://www.thehindu.com/feeder/default.rss";
const HINDU_BUSINESS = "https://www.thehindu.com/business/feeder/default.rss";
const HINDU_MARKETS = "https://www.thehindu.com/business/markets/feeder/default.rss";
const HINDU_INDUSTRY = "https://www.thehindu.com/business/Industry/feeder/default.rss";
const HINDU_AGRI = "https://www.thehindu.com/business/agri-business/feeder/default.rss";
const HINDU_AGRICULTURE = "https://www.thehindu.com/sci-tech/agriculture/feeder/default.rss";
const HINDU_EDUCATION = "https://www.thehindu.com/education/feeder/default.rss";
const IE_INDIA = "https://indianexpress.com/section/india/feed/";
const IE_BUSINESS = "https://indianexpress.com/section/business/feed/";
const IE_EDUCATION = "https://indianexpress.com/section/education/feed/";
const MINT_MARKETS = "https://www.livemint.com/rss/markets";

// Cron (khabar RAG) bhi isi list se feed bharta hai.
export const RSS_FEED_URLS: string[] = [
  AMAR_UJALA, NEWS18_NATION, TV9_HINDI, AAJ_TAK, NBT, BHASKAR_NATIONAL, VR_FIN, BT_BAZAAR, MERI_KHETI, CAREER_BHASKAR,
];

const FARM_RE = /किसान|खेत|फ़सल|फसल|मंडी|मौसम|बारिश|बीज|खाद|कृषि|अनाज|पशु|दूध|सिंचाई|आलू|प्याज|गेहूँ|गेहूं|चावल/;
const STUDY_RE = /पढ़ाई|शिक्षा|स्कूल|कॉलेज|छात्र|विश्वविद्यालय|परीक्षा|नीट|जेईई|स्कॉलरशिप|यूनिवर्सिटी|बोर्ड/;
const LEGAL_RE = /कानून|अदालत|सुप्रीम कोर्ट|हाईकोर्ट|न्यायालय|फ़ैसला|फैसला|विधेयक|बिल|संसद|जमानत|सज़ा|सजा|गिरफ़्तार|गिरफ्तार|वारंट|पुलिस/;
const FIN_RE = /शेयर|सेंसेक्स|निफ़्टी|निफ्टी|निवेश|म्यूचुअल फंड|म्यूचुअल फ़ंड|बैंक|ब्याज|महंगाई|रुपय|डॉलर|रिज़र्व बैंक|रिजर्व बैंक|आरबीआई|बजट|अर्थव्यवस्था|जीडीपी|आयकर|बीमा|सोना|चांदी|\bGDP\b|\bRBI\b|\bIPO\b|\bGST\b/;
const SELLER_RE = /व्यापार|बाज़ार|बाजार|कारोबार|ई-कॉमर्स|ई कॉमर्स|उद्योग|निर्यात|GST|जीएसटी|महंगाई|बिक्री|दुकान|उपभोक्ता|कंपनी|कंपनियों|व्यवसाय|आयात|शेयर|निवेश/i;
const CRIME_POLITICS_RE = /अपराध|हत्या|चोरी|लूट|बलात्कार|गिरफ़्तार|गिरफ्तार|पुलिस|आतंक|दंगा|धमाका|मारपीट|हमला|चुनाव|नेता|मंत्री|विधायक|सांसद|प्रधानमंत्री|मुख्यमंत्री|राजनीति|राजनीतिक|कांग्रेस|भाजपा|बीजेपी|सपा|बसपा|आम आदमी पार्टी/;

const FARM_EN = /farm|crop|kisan|mandi|monsoon|rain|seed|fertili[sz]er|agricultur|harvest|wheat|rice|paddy|onion|potato|milk|irrigation|MSP/i;
const STUDY_EN = /exam|school|college|student|universit|NEET|JEE|CUET|scholarship|board|admission|education|UGC|CBSE/i;
const LEGAL_EN = /court|law|bill|verdict|judge|bail|tribunal|petition|supreme|high court|legislation|act\b|sentenc|warrant/i;
const FIN_EN = /share|sensex|nifty|invest|mutual fund|bank|interest|inflation|rupee|dollar|RBI|budget|economy|GDP|tax|insurance|gold|silver|IPO|GST/i;
const SELLER_EN = /trade|market|business|e-?commerce|industry|export|import|GST|inflation|retail|consumer|compan|MSME|startup|sales/i;
const CRIME_POLITICS_EN = /murder|killed|rape|theft|robbery|arrest|police|terror|riot|blast|assault|attack|election|poll\b|minister|MLA|\bMP\b|Lok Sabha|Rajya Sabha|BJP|Congress|\bAAP\b|party|campaign|Modi|Rahul/i;

// Topic -> feeds. Pehli feed jisme relevant khabar ho, wahi chalegi. Koi aam fallback nahi.
const FEEDS: Record<string, Feed[]> = {
  general: [
    { url: AMAR_UJALA, label: "Amar Ujala", drop: CRIME_POLITICS_RE },
    { url: NEWS18_NATION, label: "News18 Hindi", drop: CRIME_POLITICS_RE },
    { url: TV9_HINDI, label: "TV9 Hindi", drop: CRIME_POLITICS_RE },
    { url: AAJ_TAK, label: "Aaj Tak", drop: CRIME_POLITICS_RE },
  ],
  financial: [
    { url: VR_FIN, label: "Value Research", keep: FIN_RE },
    { url: BT_BAZAAR, label: "BT Bazaar", keep: FIN_RE },
    { url: NBT, label: "Navbharat Times", keep: FIN_RE },
    { url: AMAR_UJALA, label: "Amar Ujala", keep: FIN_RE },
  ],
  seller: [
    { url: BT_BAZAAR, label: "BT Bazaar", keep: SELLER_RE, drop: CRIME_POLITICS_RE },
    { url: NBT, label: "Navbharat Times", keep: SELLER_RE, drop: CRIME_POLITICS_RE },
    { url: AMAR_UJALA, label: "Amar Ujala", keep: SELLER_RE, drop: CRIME_POLITICS_RE },
    { url: BHASKAR_NATIONAL, label: "Dainik Bhaskar", keep: SELLER_RE, drop: CRIME_POLITICS_RE },
  ],
  farmer: [
    { url: MERI_KHETI, label: "Meri Kheti" },
    { url: AMAR_UJALA, label: "Amar Ujala", keep: FARM_RE },
    { url: BHASKAR_NATIONAL, label: "Dainik Bhaskar", keep: FARM_RE },
  ],
  study: [
    { url: CAREER_BHASKAR, label: "Career Bhaskar" },
    { url: NEWS18_NATION, label: "News18 Hindi", keep: STUDY_RE },
    { url: AMAR_UJALA, label: "Amar Ujala", keep: STUDY_RE },
  ],
  legal: [
    { url: AMAR_UJALA, label: "Amar Ujala", keep: LEGAL_RE },
    { url: NEWS18_NATION, label: "News18 Hindi", keep: LEGAL_RE },
    { url: TV9_HINDI, label: "TV9 Hindi", keep: LEGAL_RE },
    { url: BHASKAR_NATIONAL, label: "Dainik Bhaskar", keep: LEGAL_RE },
  ],
};

// English app ke liye: wahi topic, English newsrooms ki feeds.
const FEEDS_EN: Record<string, Feed[]> = {
  general: [
    { url: HINDU_NATIONAL, label: "The Hindu", drop: CRIME_POLITICS_EN },
    { url: IE_INDIA, label: "The Indian Express", drop: CRIME_POLITICS_EN },
    { url: HINDU_HOME, label: "The Hindu", drop: CRIME_POLITICS_EN },
  ],
  financial: [
    { url: HINDU_MARKETS, label: "The Hindu" },
    { url: MINT_MARKETS, label: "Mint" },
    { url: HINDU_BUSINESS, label: "The Hindu", keep: FIN_EN },
    { url: IE_BUSINESS, label: "The Indian Express", keep: FIN_EN },
  ],
  seller: [
    { url: HINDU_INDUSTRY, label: "The Hindu", drop: CRIME_POLITICS_EN },
    { url: HINDU_BUSINESS, label: "The Hindu", keep: SELLER_EN, drop: CRIME_POLITICS_EN },
    { url: IE_BUSINESS, label: "The Indian Express", keep: SELLER_EN, drop: CRIME_POLITICS_EN },
  ],
  farmer: [
    { url: HINDU_AGRI, label: "The Hindu" },
    { url: HINDU_AGRICULTURE, label: "The Hindu" },
    { url: HINDU_NATIONAL, label: "The Hindu", keep: FARM_EN },
  ],
  study: [
    { url: HINDU_EDUCATION, label: "The Hindu" },
    { url: IE_EDUCATION, label: "The Indian Express" },
    { url: HINDU_NATIONAL, label: "The Hindu", keep: STUDY_EN },
  ],
  legal: [
    { url: HINDU_NATIONAL, label: "The Hindu", keep: LEGAL_EN },
    { url: IE_INDIA, label: "The Indian Express", keep: LEGAL_EN },
    { url: HINDU_HOME, label: "The Hindu", keep: LEGAL_EN },
  ],
};

// Rashifal jaisi khabren kisi bhi topic mein nahi chahiye (legal ya study ke naam par bhi nahi).
const NOISE_RE = /राशिफल|भविष्यफल|राशि वालों|horoscope|zodiac|astrolog/i;

const TTL_SECONDS = 30 * 60;
const TIMEOUT_MS = 4000;

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "public, max-age=300" },
  });
}

type Attempt = { source: string; reason: string };
type Loaded = { items: NewsItem[]; fetched_at: string; source: string };
type Fetched = { label: string; filtered: NewsItem[]; all: NewsItem[] };

// Ek feed fetch karke filter se pehle aur baad dono ki khabren lautata hai.
async function fetchFeed(feed: Feed): Promise<Fetched | Attempt> {
  const source = new URL(feed.url).host;
  let res: Response;
  try {
    res = await fetch(feed.url, { signal: AbortSignal.timeout(TIMEOUT_MS), headers: { Accept: "application/rss+xml, application/xml, text/xml" } });
  } catch (err) {
    return { source, reason: err instanceof Error ? err.name : "network" };
  }
  if (!res.ok) return { source, reason: `http_${res.status}` };
  const parsed = parseRss(await res.text());
  const label = feed.label;
  const all = parsed.map((i) => ({ ...i, source: i.source ?? label }));
  const filtered = parsed
    .filter((i) => !NOISE_RE.test(i.title) && (!feed.keep || feed.keep.test(i.title)) && !(feed.drop && feed.drop.test(i.title)))
    .map((i) => ({ ...i, source: i.source ?? label }));
  return { label, filtered, all };
}

async function loadTopic(env: Env, topic: string, lang: "hi" | "en"): Promise<Loaded> {
  const key = lang === "en" ? `news:v10:en:${topic}` : `news:v10:${topic}`;
  try {
    const hit = await env.STATE.get(key, "json");
    if (hit !== null) return hit as Loaded;
  } catch {
    // Cache na pade to seedha feed.
  }
  const feeds = (lang === "en" ? FEEDS_EN : FEEDS)[topic];
  if (!feeds) throw new ApiError("invalid_request", "यह विषय नहीं है।");

  // Sab feeds ek saath: total wait = sabse dheemi feed (TIMEOUT_MS), feeds ka jod nahi.
  const results = await Promise.all(feeds.map((feed) => fetchFeed(feed)));
  const attempts: Attempt[] = [];
  let chosen: Loaded | null = null;
  results.forEach((r) => {
    if (!("label" in r)) {
      attempts.push(r);
      return;
    }
    if (!chosen && r.filtered.length > 0) {
      chosen = { items: r.filtered, fetched_at: new Date().toISOString(), source: r.label };
    }
  });
  // Sirf relevant khabar lautao. Aam khabar kisi agent mein nahi jaati.
  const value: Loaded | null = chosen;
  if (value !== null) {
    try {
      await env.STATE.put(key, JSON.stringify(value), { expirationTtl: TTL_SECONDS });
    } catch {
      // Cache na likhe to bhi jawab do.
    }
    return value;
  }
  // Koi feed chali par khabar ek bhi nahi: "khaali" (galti nahi).
  const reached = results.some((r) => "label" in r);
  if (reached) return { items: [], fetched_at: new Date().toISOString(), source: "" };
  console.error(JSON.stringify({ event: "news_all_sources_failed", topic, attempts }));
  throw new NewsUnavailable(attempts);
}

class NewsUnavailable extends Error {
  constructor(readonly attempts: Attempt[]) {
    super("news_unavailable");
    this.name = "NewsUnavailable";
  }
}

export async function handleNews(request: Request, env: Env): Promise<Response> {
  try {
    if (request.method !== "GET") throw new ApiError("invalid_request", "सिर्फ़ GET चलता है।");
    const topic = new URL(request.url).searchParams.get("topic") ?? "general";
    if (!Object.prototype.hasOwnProperty.call(FEEDS, topic)) throw new ApiError("invalid_request", "यह विषय नहीं है।");
    // lang=en: English khabren. Kuch aur (ya na ho) to Hindi.
    const lang = new URL(request.url).searchParams.get("lang") === "en" ? "en" : "hi";
    const { items, fetched_at, source } = await loadTopic(env, topic, lang);
    return json({ ok: true, topic, lang, items, source, fetched_at });
  } catch (err) {
    if (err instanceof NewsUnavailable) {
      // Kaaran sirf host aur gadbad ka prakaar: koi secret ya poora URL nahi.
      return json({ ok: false, error: { code: "provider_unavailable", message: "खबरें अभी नहीं आ पा रहीं।", retryable: true }, attempts: err.attempts }, 503);
    }
    return toErrorResponse(err);
  }
}
