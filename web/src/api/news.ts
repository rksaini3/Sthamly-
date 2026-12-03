// Sthamly AI web: home ki RSS khabrein (/api/news). Login zaroori nahi. Fail hone par khaali list.
import { API_BASE } from "../lib/apiBase";

export interface NewsItem {
  title: string;
  link: string;
  source: string | null;
  published_at: string | null;
}

export async function fetchNews(topic: string, signal?: AbortSignal): Promise<NewsItem[]> {
  try {
    const res = await fetch(`${API_BASE}/api/news?topic=${encodeURIComponent(topic)}`, { signal });
    if (!res.ok) return [];
    const body = (await res.json()) as { items?: NewsItem[] };
    return Array.isArray(body.items) ? body.items : [];
  } catch {
    return [];
  }
}
