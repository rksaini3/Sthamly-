// Sthamly AI Worker: GET /api/news?topic=general|seller|farmer
// Khula (login zaroori nahi). Topic allowlist se, user ka URL kabhi nahi chalta. 30 min KV cache.
import type { Env } from "../env";
import { ApiError, toErrorResponse } from "../errors";
import { parseRss, type NewsItem } from "../news/rss";

// Har topic ke liye kai स्रोत, क्रम से. Pehla jo khabar de, wahi chalta hai. Har fail ka kaaran jawab mein jaata hai.
const FEEDS: Record<string, string[]> = {
  general: [
    "https://feeds.bbci.co.uk/hindi/rss.xml",
    "https://news.google.com/rss?hl=hi&gl=IN&ceid=IN:hi",
  ],
  seller: [
    "https://news.google.com/rss/search?q=" + encodeURIComponent("ई-कॉमर्स Meesho Flipkart Amazon sellers India") + "&hl=hi&gl=IN&ceid=IN:hi",
  ],
  farmer: [
    "https://news.google.com/rss/search?q=" + encodeURIComponent("किसान मंडी भाव मौसम") + "&hl=hi&gl=IN&ceid=IN:hi",
  ],
};
const TTL_SECONDS = 30 * 60;
const TIMEOUT_MS = 6000;

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "public, max-age=300" },
  });
}

type Attempt = { source: string; reason: string };

async function trySource(url: string): Promise<{ items: NewsItem[] } | Attempt> {
  const source = new URL(url).host;
  let res: Response;
  try {
    res = await fetch(url, { signal: AbortSignal.timeout(TIMEOUT_MS), headers: { Accept: "application/rss+xml, application/xml, text/xml" } });
  } catch (err) {
    return { source, reason: err instanceof Error ? err.name : "network" };
  }
  if (!res.ok) return { source, reason: `http_${res.status}` };
  const items = parseRss(await res.text());
  return items.length > 0 ? { items } : { source, reason: "no_items" };
}

async function loadTopic(env: Env, topic: string): Promise<{ items: NewsItem[]; fetched_at: string; source: string }> {
  const key = `news:v2:${topic}`;
  try {
    const hit = await env.STATE.get(key, "json");
    if (hit !== null) return hit as { items: NewsItem[]; fetched_at: string; source: string };
  } catch {
    // Cache na pade to seedha feed.
  }
  const urls = FEEDS[topic];
  if (!urls) throw new ApiError("invalid_request", "यह विषय नहीं है।");
  const attempts: Attempt[] = [];
  for (const url of urls) {
    const r = await trySource(url);
    if ("items" in r) {
      const value = { items: r.items, fetched_at: new Date().toISOString(), source: new URL(url).host };
      try {
        await env.STATE.put(key, JSON.stringify(value), { expirationTtl: TTL_SECONDS });
      } catch {
        // Cache na likhe to bhi jawab do.
      }
      return value;
    }
    attempts.push(r);
  }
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
