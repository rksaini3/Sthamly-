// Chat mein kisi bhi app ka naam pehchanne ke liye: Composio ke popular apps ki list, KV mein 24 ghante cache.
// Isse "Shopify mein order dikhao" jaise message par bhi connect link ya kaam chalta hai, chahe app hamari chhoti alias list mein na ho.

import { listToolkits } from "./toolkits";

const CACHE_KEY = "composio_catalog:v1";
const CACHE_TTL_S = 24 * 60 * 60;
const PAGES = 6; // 6 x 50 = top 300 apps
const MIN_NAME_LEN = 4;

export interface CatalogApp {
  slug: string;
  name: string;
}

interface KvLike {
  get(key: string): Promise<string | null>;
  put(key: string, value: string, opts?: { expirationTtl?: number }): Promise<void>;
}

export async function getCatalog(kv: KvLike, apiKey: string, fetchImpl: typeof fetch = fetch): Promise<CatalogApp[]> {
  try {
    const cached = await kv.get(CACHE_KEY);
    if (cached) {
      const parsed = JSON.parse(cached) as unknown;
      if (Array.isArray(parsed)) return parsed as CatalogApp[];
    }
  } catch {
    // cache kharab ho to phir se laate hain
  }
  const apps: CatalogApp[] = [];
  let cursor: string | null = null;
  try {
    for (let i = 0; i < PAGES; i++) {
      const page = await listToolkits({ apiKey, search: "", limit: 50, cursor, role: "general" }, fetchImpl);
      for (const it of page.items) apps.push({ slug: it.slug, name: it.name });
      if (!page.nextCursor) break;
      cursor = page.nextCursor;
    }
  } catch {
    if (apps.length === 0) return [];
  }
  if (apps.length > 0) await kv.put(CACHE_KEY, JSON.stringify(apps), { expirationTtl: CACHE_TTL_S }).catch(() => undefined);
  return apps;
}

function escapeRe(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

// Message mein jin apps ka naam (poora shabd) aaya hai. `skip` mein pehle se pehchane gaye slugs.
export function catalogMentions(message: string, catalog: CatalogApp[], skip: ReadonlySet<string>, max = 3): string[] {
  const lower = message.toLowerCase();
  const out: string[] = [];
  for (const app of catalog) {
    if (skip.has(app.slug)) continue;
    const names = new Set([app.name.toLowerCase(), app.slug.replace(/_/g, " ")]);
    const hit = [...names].some(
      (n) => n.length >= MIN_NAME_LEN && new RegExp(`(^|[^a-z0-9])${escapeRe(n)}($|[^a-z0-9])`).test(lower),
    );
    if (hit) out.push(app.slug);
    if (out.length >= max) break;
  }
  return out;
}
