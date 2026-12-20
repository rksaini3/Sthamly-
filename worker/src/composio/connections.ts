// Sthamly worker: user ke connected apps (Composio ke ACTIVE connected accounts) aur tool chalana.
// Har call user_id ke saath hota hai, taaki ek user ka account dusre ko na mile.

import { ApiError } from "../errors";
import { COMPOSIO_BASE } from "./client";

const TIMEOUT_MS = 10000;

// Us user ke ACTIVE connected accounts ke toolkit slugs.
export async function listActiveToolkits(
  userId: string,
  apiKey: string,
  fetchImpl: typeof fetch = fetch,
): Promise<string[]> {
  const qs = new URLSearchParams();
  qs.append("user_ids", userId);
  qs.append("statuses", "ACTIVE");

  let res: Response;
  try {
    res = await fetchImpl(`${COMPOSIO_BASE}/connected_accounts?${qs.toString()}`, {
      method: "GET",
      headers: { "x-api-key": apiKey },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch {
    throw new ApiError("provider_unavailable");
  }
  if (!res.ok) throw new ApiError("provider_unavailable");

  const body = (await res.json().catch(() => null)) as { items?: unknown } | null;
  if (!body || !Array.isArray(body.items)) return [];

  const slugs = new Set<string>();
  for (const item of body.items) {
    const toolkit = (item as { toolkit?: { slug?: unknown } } | null)?.toolkit;
    const slug = toolkit?.slug;
    if (typeof slug === "string") slugs.add(slug);
  }
  return [...slugs].sort();
}

export interface ToolRunResult {
  ok: boolean;
  data: unknown;
  error: string | null;
}

// Ek tool user ke connected account se chalata hai. Fail hone par ok=false (throw nahi).
export async function executeComposioTool(
  toolSlug: string,
  userId: string,
  args: Record<string, unknown>,
  apiKey: string,
  fetchImpl: typeof fetch = fetch,
): Promise<ToolRunResult> {
  let res: Response;
  try {
    res = await fetchImpl(`${COMPOSIO_BASE}/tools/execute/${encodeURIComponent(toolSlug)}`, {
      method: "POST",
      headers: { "x-api-key": apiKey, "Content-Type": "application/json" },
      body: JSON.stringify({ user_id: userId, arguments: args }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch {
    return { ok: false, data: null, error: "provider_unavailable" };
  }

  const body = (await res.json().catch(() => null)) as
    | { data?: unknown; successful?: unknown; error?: unknown }
    | null;
  if (!res.ok || !body) {
    const err = body?.error;
    const msg = typeof err === "object" && err !== null ? (err as { message?: unknown }).message : err;
    return { ok: false, data: null, error: typeof msg === "string" ? msg : "tool_failed" };
  }
  if (body.successful !== true) {
    return { ok: false, data: null, error: typeof body.error === "string" ? body.error : "tool_failed" };
  }
  return { ok: true, data: body.data ?? null, error: null };
}

// Ek toolkit ka connection hatana (ChatGPT ki tarah "Uninstall/Disconnect"): user ke us toolkit ke
// sabhi connected accounts Composio se delete. Ek bhi na mile to 0 (error nahi). Kitne hate, woh lautata hai.
export async function disconnectToolkit(
  userId: string,
  toolkitSlug: string,
  apiKey: string,
  fetchImpl: typeof fetch = fetch,
): Promise<number> {
  const qs = new URLSearchParams();
  qs.append("user_ids", userId);
  let res: Response;
  try {
    res = await fetchImpl(`${COMPOSIO_BASE}/connected_accounts?${qs.toString()}`, {
      method: "GET",
      headers: { "x-api-key": apiKey },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch {
    throw new ApiError("provider_unavailable");
  }
  if (!res.ok) throw new ApiError("provider_unavailable");
  const body = (await res.json().catch(() => null)) as { items?: unknown } | null;
  const items = Array.isArray(body?.items) ? (body?.items as unknown[]) : [];

  let removed = 0;
  for (const item of items) {
    const acc = item as { id?: unknown; toolkit?: { slug?: unknown } } | null;
    if (acc?.toolkit?.slug !== toolkitSlug || typeof acc.id !== "string") continue;
    let del: Response;
    try {
      del = await fetchImpl(`${COMPOSIO_BASE}/connected_accounts/${encodeURIComponent(acc.id)}`, {
        method: "DELETE",
        headers: { "x-api-key": apiKey },
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
    } catch {
      throw new ApiError("provider_unavailable");
    }
    if (!del.ok && del.status !== 404) throw new ApiError("provider_unavailable");
    removed += 1;
  }
  return removed;
}
