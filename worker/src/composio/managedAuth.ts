// Sthamly worker: Composio ka managed auth (store ke alawa baaki apps ke liye). Har toolkit ka ek auth config,
// jo pehli baar banta hai aur KV (STATE) mein rakha jaata hai, taaki har click par naya config na bane.

import { ApiError } from "../errors";

const COMPOSIO_BASE_V31 = "https://backend.composio.dev/api/v3.1";
const SLUG_RE = /^[a-z0-9_-]{1,64}$/;
const TIMEOUT_MS = 8000;

export function isToolkitSlug(value: unknown): value is string {
  return typeof value === "string" && SLUG_RE.test(value);
}

export async function ensureManagedAuthConfig(
  slug: string,
  apiKey: string,
  kv: KVNamespace,
  fetchImpl: typeof fetch = fetch,
): Promise<string | null> {
  if (!isToolkitSlug(slug)) return null;
  const key = `composio_ac:${slug}`;

  const cached = await kv.get(key);
  if (cached) return cached;

  let res: Response;
  try {
    res = await fetchImpl(`${COMPOSIO_BASE_V31}/auth_configs`, {
      method: "POST",
      headers: { "x-api-key": apiKey, "Content-Type": "application/json" },
      body: JSON.stringify({
        toolkit: { slug },
        auth_config: { type: "use_composio_managed_auth", name: slug },
      }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch {
    throw new ApiError("provider_unavailable");
  }
  if (!res.ok) return null;

  const body = (await res.json().catch(() => null)) as { auth_config?: { id?: unknown } } | null;
  const id = body?.auth_config?.id;
  if (typeof id !== "string" || !id.startsWith("ac_")) return null;

  await kv.put(key, id);
  return id;
}
