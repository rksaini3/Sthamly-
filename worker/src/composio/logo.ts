// Sthamly worker: app ka logo. Browser seedha bahar ke host se image nahi lega (CSP block karta hai),
// isliye worker Composio se logo lekar deta hai. Client se URL nahi liya jaata, sirf slug. Isliye ye open proxy nahi hai.

import { COMPOSIO_BASE } from "./client";

const SLUG_RE = /^[a-z0-9_-]{1,64}$/;
const MAX_BYTES = 512 * 1024;
const TIMEOUT_MS = 8000;

export interface ToolkitLogo {
  body: ArrayBuffer;
  contentType: string;
}

export async function fetchToolkitLogo(
  slug: string,
  apiKey: string,
  fetchImpl: typeof fetch = fetch,
): Promise<ToolkitLogo | null> {
  if (!SLUG_RE.test(slug)) return null;

  const meta = await fetchImpl(`${COMPOSIO_BASE}/toolkits/${slug}`, {
    method: "GET",
    headers: { "x-api-key": apiKey },
    signal: AbortSignal.timeout(TIMEOUT_MS),
  }).catch(() => null);
  if (!meta || !meta.ok) return null;

  const json = (await meta.json().catch(() => null)) as { meta?: { logo?: unknown } } | null;
  const logo = json?.meta?.logo;
  if (typeof logo !== "string" || !logo.startsWith("https://")) return null;

  const img = await fetchImpl(logo, { method: "GET", signal: AbortSignal.timeout(TIMEOUT_MS) }).catch(() => null);
  if (!img || !img.ok) return null;

  const contentType = img.headers.get("content-type") ?? "";
  if (!contentType.startsWith("image/")) return null;

  const body = await img.arrayBuffer();
  if (body.byteLength === 0 || body.byteLength > MAX_BYTES) return null;
  return { body, contentType };
}
