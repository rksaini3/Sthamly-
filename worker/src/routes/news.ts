// Sthamly AI Worker: GET /api/news?topic=general|seller|farmer
// Khula (login zaroori nahi). Topic allowlist se, user ka URL kabhi nahi chalta. 30 min KV cache.
import type { Env } from "../env";
import { ApiError, toErrorResponse } from "../errors";
import { parseRss, type NewsItem } from "../news/rss";

const FEEDS: Record<string, string> = {
  general: "https://news.google.com/rss?hl=hi&gl=IN&ceid=IN:hi",
  seller: "https://news.google.com/rss/search?q=" + encodeURIComponent("ई-कॉमर्स Meesho Flipkart Amazon sellers India") + "&hl=hi&gl=IN&ceid=IN:hi",
  farmer: "https://news.google.com/rss/search?q=" + encodeURIComponent("किसान मंडी भाव मौसम") + "&hl=hi&gl=IN&ceid=IN:hi",
};
const TTL_SECONDS = 30 * 60;
const TIMEOUT_MS = 6000;

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "public, max-age=300" },
  });
}

async function loadTopic(env: Env, topic: string): Promise<{ items: NewsItem[]; fetched_at: string }> {
  const key = `news:v1:${topic}`;
  try {
    const hit = await env.STATE.get(key, "json");
    if (hit !== null) return hit as { items: NewsItem[]; fetched_at: string };
  } catch {
    // Cache na pade to seedha feed.
  }
  const feed = FEEDS[topic];
  if (!feed) throw new ApiError("invalid_request", "यह विषय नहीं है।");
  const res = await fetch(feed, { signal: AbortSignal.timeout(TIMEOUT_MS), headers: { Accept: "application/rss+xml, application/xml" } });
  if (!res.ok) throw new ApiError("provider_unavailable", "खबरें अभी नहीं मिल पा रहीं।");
  const items = parseRss(await res.text());
  const value = { items, fetched_at: new Date().toISOString() };
  try {
    await env.STATE.put(key, JSON.stringify(value), { expirationTtl: TTL_SECONDS });
  } catch {
    // Cache na likhe to bhi jawab do.
  }
  return value;
}

export async function handleNews(request: Request, env: Env): Promise<Response> {
  try {
    if (request.method !== "GET") throw new ApiError("invalid_request", "सिर्फ़ GET चलता है।");
    const topic = new URL(request.url).searchParams.get("topic") ?? "general";
    if (!Object.prototype.hasOwnProperty.call(FEEDS, topic)) throw new ApiError("invalid_request", "यह विषय नहीं है।");
    const { items, fetched_at } = await loadTopic(env, topic);
    return json({ ok: true, topic, items, source: "Google News", fetched_at });
  } catch (err) {
    return toErrorResponse(err);
  }
}
