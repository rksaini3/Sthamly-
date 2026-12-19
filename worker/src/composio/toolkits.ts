// Composio ke toolkits (apps) ki list, search ke saath। Response mein sirf jaroori fields jaate hain।
// Pehle 4 jaroori platforms hamesha upar; baaki Composio se search par aate hain।

import { ApiError } from "../errors";
import { COMPOSIO_BASE } from "./client";
import { featuredFor, isRole, type Role } from "./featured";

const TIMEOUT_MS = 10_000;
const MAX_SEARCH = 80;
const MAX_LIMIT = 50;

export interface AppItem {
  slug: string;
  name: string;
  logo: string | null;
  categories: string[];
  featured: boolean;
  composioManaged: boolean;
}

export interface AppsPage {
  items: AppItem[];
  nextCursor: string | null;
}

export interface ListInput {
  apiKey: string;
  search: string;
  limit: number;
  cursor: string | null;
  role: Role;
}

// Input ko saaf karta hai: lambai, khaali search, aur limit ki seema।
export function normalizeListInput(
  raw: { search?: unknown; limit?: unknown; cursor?: unknown; role?: unknown },
  apiKey: string,
): ListInput {
  const role: Role = isRole(raw.role) ? raw.role : "general";
  const search = typeof raw.search === "string" ? raw.search.trim().slice(0, MAX_SEARCH) : "";
  const limitNum = typeof raw.limit === "string" ? Number(raw.limit) : 20;
  const limit = Number.isInteger(limitNum) && limitNum > 0 ? Math.min(limitNum, MAX_LIMIT) : 20;
  const cursor = typeof raw.cursor === "string" && raw.cursor.length > 0 && raw.cursor.length <= 200 ? raw.cursor : null;
  return { apiKey, search, limit, cursor, role };
}

function categoryNames(meta: unknown): string[] {
  if (typeof meta !== "object" || meta === null) return [];
  const cats = (meta as { categories?: unknown }).categories;
  if (!Array.isArray(cats)) return [];
  return cats
    .map((c) => (typeof c === "object" && c !== null ? (c as { name?: unknown }).name : null))
    .filter((n): n is string => typeof n === "string")
    .slice(0, 5);
}

// Har slug ko Composio ki asli catalog se milata hai; sirf wahi rakhta hai jo catalog mein hai.
// Catalog na mile (ya key na ho) to list jaisi hai waisi lautaati hai.
export async function verifyToolkitSlugs(
  slugs: string[],
  apiKey: string | undefined,
  fetchImpl: typeof fetch = fetch,
): Promise<string[]> {
  if (slugs.length === 0 || !apiKey) return slugs;
  try {
    const checks = await Promise.all(
      slugs.map(async (slug) => {
        const page = await listToolkits({ apiKey, search: slug, limit: 10, cursor: null, role: "general" }, fetchImpl);
        return page.items.some((item) => item.slug === slug) ? slug : null;
      }),
    );
    return checks.filter((s): s is string => s !== null);
  } catch {
    return slugs;
  }
}

export async function listToolkits(input: ListInput, fetchImpl: typeof fetch = fetch): Promise<AppsPage> {
  const qs = new URLSearchParams({ limit: String(input.limit), sort_by: "usage" });
  if (input.search) qs.set("search", input.search);
  if (input.cursor) qs.set("cursor", input.cursor);

  let res: Response;
  try {
    res = await fetchImpl(`${COMPOSIO_BASE}/toolkits?${qs.toString()}`, {
      method: "GET",
      headers: { "x-api-key": input.apiKey },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch {
    throw new ApiError("provider_unavailable");
  }
  if (!res.ok) throw new ApiError("provider_unavailable");

  const body = (await res.json().catch(() => null)) as { items?: unknown; next_cursor?: unknown } | null;
  if (!body || !Array.isArray(body.items)) throw new ApiError("provider_unavailable");

  const featuredSet = new Set(featuredFor(input.role));
  const items: AppItem[] = [];
  for (const raw of body.items) {
    if (typeof raw !== "object" || raw === null) continue;
    const r = raw as { slug?: unknown; name?: unknown; composio_managed_auth_schemes?: unknown; meta?: unknown };
    if (typeof r.slug !== "string" || typeof r.name !== "string") continue;
    const meta = (typeof r.meta === "object" && r.meta !== null ? r.meta : {}) as { logo?: unknown };
    items.push({
      slug: r.slug,
      name: r.name,
      logo: typeof meta.logo === "string" && meta.logo.startsWith("https://") ? meta.logo : null,
      categories: categoryNames(r.meta),
      featured: featuredSet.has(r.slug),
      composioManaged: Array.isArray(r.composio_managed_auth_schemes) && r.composio_managed_auth_schemes.length > 0,
    });
  }

  // Jab search na ho, to jaroori platforms sabse upar।
  if (!input.search) items.sort((a, b) => Number(b.featured) - Number(a.featured));

  return {
    items,
    nextCursor: typeof body.next_cursor === "string" ? body.next_cursor : null,
  };
}
