// Composio (managed OAuth + tools) ka chhota client. Sirf wahi jo Shopify connect ke liye chahiye।
// Key sirf server par (wrangler secret COMPOSIO_API_KEY), kabhi browser ya repo mein nahi।
// Base URL community SDK se liya gaya hai; live key se pehli baar verify karein।

import { ApiError } from "../errors";

export const COMPOSIO_BASE = "https://backend.composio.dev/api/v3";
const TIMEOUT_MS = 10_000;

export interface ComposioSecrets {
  apiKey: string;
  shopifyAuthConfigId: string;
}

// User ke liye Shopify connect link (OAuth shuru karne ka URL) banata hai.
export async function createShopifyConnectLink(
  secrets: ComposioSecrets,
  userId: string,
  fetchImpl: typeof fetch = fetch,
): Promise<string> {
  let res: Response;
  try {
    res = await fetchImpl(`${COMPOSIO_BASE}/connected_accounts/link`, {
      method: "POST",
      headers: { "x-api-key": secrets.apiKey, "Content-Type": "application/json" },
      body: JSON.stringify({ auth_config_id: secrets.shopifyAuthConfigId, user_id: userId }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch {
    throw new ApiError("provider_unavailable");
  }
  if (!res.ok) throw new ApiError("provider_unavailable");

  const body = (await res.json().catch(() => null)) as { redirect_url?: unknown } | null;
  if (!body || typeof body.redirect_url !== "string") throw new ApiError("provider_unavailable");
  const url = new URL(body.redirect_url);
  if (url.protocol !== "https:") throw new ApiError("provider_unavailable");
  return url.toString();
}
