// Sthamly AI Worker: RSS khabren fetch karke news_items mein bharta hai (RAG ka "retrieve" wala data).
// Har feed par timeout. Dedupe URL ke SHA-256 hash se. Embedding Workers AI se (bge-m3, multilingual).
// Koi bhi galti poore run ko nahi rokti: jo feed fail ho, use skip karte hain.
import type { Env } from "../env";
import type { SupabaseClient } from "../supabase";
import { parseRss, type NewsItem } from "./rss";

export const EMBED_MODEL = "@cf/baai/bge-m3";
export const EMBED_DIM = 1024;
const FEED_TIMEOUT_MS = 4000;
const RETAIN_DAYS = 30;

export interface NewsRow {
  url_hash: string;
  title_hash: string;
  title: string;
  url: string;
  source: string | null;
  published_at: string | null;
  embedding: number[];
}

export async function sha256Hex(text: string): Promise<string> {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, "0")).join("");
}

// Headline ko ek jaisa karo (case, space, punctuation), taaki same ख़बर ke alag-alag spelling bhi ek hi hon.
export function normalizeTitle(title: string): string {
  return title.toLowerCase().replace(/[\p{P}\p{S}\s]+/gu, " ").trim();
}

// Naya item hi chuno: URL pehle se DB mein ho, ya same headline pehle aa chuki ho, to chhodo.
// Embedding sirf inhi par lagta hai, isliye kharcha bachta hai. Pure function, test ke liye.
export function pickNew(
  items: NewsItem[],
  urlHashes: string[],
  titleHashes: string[],
  existingUrl: Set<string>,
  existingTitle: Set<string>,
): { item: NewsItem; hash: string; titleHash: string }[] {
  const out: { item: NewsItem; hash: string; titleHash: string }[] = [];
  const seenUrl = new Set<string>();
  const seenTitle = new Set<string>();
  items.forEach((item, i) => {
    const hash = urlHashes[i];
    const titleHash = titleHashes[i];
    if (hash === undefined || titleHash === undefined) return;
    if (existingUrl.has(hash) || seenUrl.has(hash)) return;
    if (existingTitle.has(titleHash) || seenTitle.has(titleHash)) return;
    seenUrl.add(hash);
    seenTitle.add(titleHash);
    out.push({ item, hash, titleHash });
  });
  return out;
}

// Workers AI embedding. Jawab ka shape na mile to null (cron ruka nahi, bas us batch ko chhoda).
export async function embedTexts(env: Env, texts: string[]): Promise<number[][] | null> {
  if (texts.length === 0) return [];
  try {
    const ai = (env as Env & { AI?: { run: (model: string, input: unknown) => Promise<unknown> } }).AI;
    if (!ai) return null;
    const out = (await ai.run(EMBED_MODEL, { text: texts })) as { data?: unknown };
    const data = Array.isArray(out.data) ? out.data : null;
    if (data === null || data.length !== texts.length) return null;
    const vectors = data as number[][];
    if (vectors.some((v) => !Array.isArray(v) || v.length !== EMBED_DIM)) return null;
    return vectors;
  } catch {
    console.error(JSON.stringify({ event: "news_embed_failed" }));
    return null;
  }
}

async function fetchItems(url: string): Promise<NewsItem[]> {
  try {
    const res = await fetch(url, {
      signal: AbortSignal.timeout(FEED_TIMEOUT_MS),
      headers: { Accept: "application/rss+xml, application/xml, text/xml" },
    });
    if (!res.ok) return [];
    return parseRss(await res.text());
  } catch {
    return [];
  }
}

// Ek cron run: sab feeds, naye items, embedding, insert, purani khabren hatana.
export async function runNewsIngest(env: Env, db: SupabaseClient, feedUrls: string[]): Promise<{ added: number }> {
  const lists = await Promise.all(feedUrls.map((u) => fetchItems(u)));
  const items = lists.flat().filter((i) => i.link.startsWith("https://") || i.link.startsWith("http://"));
  if (items.length === 0) return { added: 0 };

  const urlHashes = await Promise.all(items.map((i) => sha256Hex(i.link)));
  const titleHashes = await Promise.all(items.map((i) => sha256Hex(normalizeTitle(i.title))));
  const inList = (xs: string[]) => xs.map((h) => `"${h}"`).join(",");
  const [byUrl, byTitle] = await Promise.all([
    db.select<{ url_hash: string }>("news_items", `select=url_hash&url_hash=in.(${inList(urlHashes)})`),
    db.select<{ title_hash: string }>("news_items", `select=title_hash&title_hash=in.(${inList(titleHashes)})`),
  ]);
  const fresh = pickNew(
    items,
    urlHashes,
    titleHashes,
    new Set(byUrl.map((r) => r.url_hash)),
    new Set(byTitle.map((r) => r.title_hash)),
  );
  if (fresh.length === 0) {
    await pruneOld(db);
    return { added: 0 };
  }

  const vectors = await embedTexts(env, fresh.map((f) => f.item.title));
  if (vectors === null) return { added: 0 };

  const rows: NewsRow[] = fresh.map((f, i) => ({
    url_hash: f.hash,
    title_hash: f.titleHash,
    title: f.item.title.slice(0, 300),
    url: f.item.link,
    source: f.item.source,
    published_at: f.item.published_at,
    embedding: vectors[i] ?? [],
  }));
  await db.insert("news_items", rows as unknown as Record<string, unknown>[], { onConflict: "url_hash", conflict: "ignore" });
  await pruneOld(db);
  return { added: rows.length };
}

async function pruneOld(db: SupabaseClient): Promise<void> {
  const cutoff = new Date(Date.now() - RETAIN_DAYS * 24 * 60 * 60 * 1000).toISOString();
  try {
    await db.delete("news_items", `fetched_at=lt.${cutoff}`);
  } catch {
    console.error(JSON.stringify({ event: "news_prune_failed" }));
  }
}
