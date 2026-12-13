// Sthamly AI Worker: GET /api/news?topic=general|seller|farmer|financial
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

const BBC_HINDI = "https://feeds.bbci.co.uk/hindi/rss.xml";
// Har agent ki apni filter wali khabren. Koi aam fallback nahi: relevant khabar na ho to section chhupa rahega.
// Google News Cloudflare se nahi chalta, isliye yahan sirf seedhi feeds.
const FARM_RE = /किसान|खेत|फ़सल|फसल|मंडी|मौसम|बारिश|बीज|खाद|कृषि|अनाज|पशु|दूध|सिंचाई|आलू|प्याज|गेहूँ|गेहूं|चावल/;
const STUDY_RE = /पढ़ाई|शिक्षा|स्कूल|कॉलेज|छात्र|विश्वविद्यालय|परीक्षा|नीट|जेईई|स्कॉलरशिप|यूनिवर्सिटी|बोर्ड/;
const LEGAL_RE = /कानून|अदालत|सुप्रीम कोर्ट|हाईकोर्ट|न्यायालय|फ़ैसला|फैसला|विधेयक|बिल|संसद|जमानत|सज़ा|सजा|गिरफ़्तार|गिरफ्तार|वारंट|पुलिस/;
const FIN_RE = /शेयर|सेंसेक्स|निफ़्टी|निफ्टी|निवेश|म्यूचुअल फंड|म्यूचुअल फ़ंड|बैंक|ब्याज|महंगाई|रुपय|डॉलर|रिज़र्व बैंक|रिजर्व बैंक|आरबीआई|बजट|अर्थव्यवस्था|जीडीपी|आयकर|बीमा|सोना|चांदी|\bGDP\b|\bRBI\b|\bIPO\b|\bGST\b/;
const SELLER_RE = /व्यापार|बाज़ार|बाजार|कारोबार|ई-कॉमर्स|ई कॉमर्स|उद्योग|निर्यात|GST|जीएसटी|महंगाई|बिक्री|दुकान|उपभोक्ता|कंपनी|कंपनियों|व्यवसाय|आयात|शेयर|निवेश/i;
const CRIME_POLITICS_RE = /अपराध|हत्या|चोरी|लूट|बलात्कार|गिरफ़्तार|गिरफ्तार|पुलिस|आतंक|दंगा|धमाका|मारपीट|हमला|चुनाव|नेता|मंत्री|विधायक|सांसद|प्रधानमंत्री|मुख्यमंत्री|राजनीति|राजनीतिक|कांग्रेस|भाजपा|बीजेपी|सपा|बसपा|आम आदमी पार्टी/;
const VR_FIN = "https://hindi.valueresearchonline.com/stories/type/143/trending/rss/";
const BT_BAZAAR = "https://bazaar.businesstoday.in/rssfeeds?id=home";

// Topic -> feeds (har ek apne filter ke saath). Pehla jisme relevant khabar ho, wahi chalega.
const FEEDS: Record<string, Feed[]> = {
  general: [{ url: BBC_HINDI, label: "BBC Hindi", drop: CRIME_POLITICS_RE }],
  financial: [
    { url: VR_FIN, label: "Value Research", keep: FIN_RE },
    { url: BT_BAZAAR, label: "BT Bazaar", keep: FIN_RE },
    { url: BBC_HINDI, label: "BBC Hindi", keep: FIN_RE },
  ],
  seller: [
    { url: BT_BAZAAR, label: "BT Bazaar", keep: SELLER_RE, drop: CRIME_POLITICS_RE },
    { url: BBC_HINDI, label: "BBC Hindi", keep: SELLER_RE, drop: CRIME_POLITICS_RE },
  ],
  farmer: [{ url: BBC_HINDI, label: "BBC Hindi", keep: FARM_RE }],
  study: [{ url: BBC_HINDI, label: "BBC Hindi", keep: STUDY_RE }],
  legal: [{ url: BBC_HINDI, label: "BBC Hindi", keep: LEGAL_RE }],
};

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
    .filter((i) => (!feed.keep || feed.keep.test(i.title)) && !(feed.drop && feed.drop.test(i.title)))
    .map((i) => ({ ...i, source: i.source ?? label }));
  return { label, filtered, all };
}

async function loadTopic(env: Env, topic: string): Promise<Loaded> {
  const key = `news:v7:${topic}`;
  try {
    const hit = await env.STATE.get(key, "json");
    if (hit !== null) return hit as Loaded;
  } catch {
    // Cache na pade to seedha feed.
  }
  const feeds = FEEDS[topic];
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
    const { items, fetched_at, source } = await loadTopic(env, topic);
    return json({ ok: true, topic, items, source, fetched_at });
  } catch (err) {
    if (err instanceof NewsUnavailable) {
      // Kaaran sirf host aur gadbad ka prakaar: koi secret ya poora URL nahi.
      return json({ ok: false, error: { code: "provider_unavailable", message: "खबरें अभी नहीं आ पा रहीं।", retryable: true }, attempts: err.attempts }, 503);
    }
    return toErrorResponse(err);
  }
}
