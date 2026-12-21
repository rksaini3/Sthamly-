// Sthamly AI web: home ki RSS khabrein (/api/news). Login zaroori nahi. Fail hone par khaali list.
import { API_BASE } from "../lib/apiBase";

export interface NewsItem {
  title: string;
  link: string;
  source: string | null;
  published_at: string | null;
}

export type NewsState =
  | { status: "ok"; items: NewsItem[] }
  | { status: "empty" }
  | { status: "error"; code: string };

export async function fetchNews(topic: string, lang: "hi" | "en", signal?: AbortSignal): Promise<NewsState> {
  try {
    const res = await fetch(`${API_BASE}/api/news?topic=${encodeURIComponent(topic)}&lang=${lang}`, { signal });
    if (!res.ok) return { status: "error", code: `http_${res.status}` };
    const body = (await res.json()) as { items?: NewsItem[] };
    const items = Array.isArray(body.items) ? body.items : [];
    return items.length > 0 ? { status: "ok", items } : { status: "empty" };
  } catch (err) {
    if (signal?.aborted) return { status: "empty" };
    return { status: "error", code: err instanceof Error ? err.name : "network" };
  }
}
