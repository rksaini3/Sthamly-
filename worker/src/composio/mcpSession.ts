// Sthamly worker: user ke liye Composio tool-router session (MCP URL + headers).
// Session user_id se bandta hai, aur har user ka apna account isi se judta hai.

import { COMPOSIO_BASE } from "./client";

const TIMEOUT_MS = 10000;
const CACHE_TTL_S = 3000; // session ke expire hone se pehle naya bana lena

export interface McpSession {
  url: string;
  headers: Record<string, string>;
}

// Session banata hai. Galat response par null (throw nahi).
export async function createMcpSession(
  userId: string,
  apiKey: string,
  fetchImpl: typeof fetch = fetch,
): Promise<McpSession | null> {
  let res: Response;
  try {
    res = await fetchImpl(`${COMPOSIO_BASE.replace("/api/v3", "")}/api/v3.1/tool_router/session`, {
      method: "POST",
      headers: { "x-api-key": apiKey, "Content-Type": "application/json" },
      body: JSON.stringify({ user_id: userId }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch (err) {
    console.error(JSON.stringify({ event: "mcp_session_network_error", message: String(err) }));
    return null;
  }
  if (!res.ok) {
    // Asli karan Cloudflare logs mein dikhe (key ya request ka galat hona).
    const text = await res.text().catch(() => "");
    console.error(JSON.stringify({ event: "mcp_session_failed", status: res.status, body: text.slice(0, 300) }));
    return null;
  }
  const body = (await res.json().catch(() => null)) as
    | { mcp?: { url?: unknown; headers?: unknown } }
    | null;
  const url = body?.mcp?.url;
  const headers = body?.mcp?.headers;
  if (typeof url !== "string" || !url.startsWith("https://")) return null;
  if (typeof headers !== "object" || headers === null) return null;
  const clean: Record<string, string> = {};
  for (const [k, v] of Object.entries(headers as Record<string, unknown>)) {
    if (typeof v === "string") clean[k] = v;
  }
  return { url, headers: clean };
}

// KV se cache, taaki har chat message par naya session na bane.
export async function getMcpSession(
  kv: KVNamespace,
  userId: string,
  apiKey: string,
  fetchImpl: typeof fetch = fetch,
): Promise<McpSession | null> {
  const key = `mcp_session:${userId}`;
  try {
    const raw = await kv.get(key);
    if (raw) return JSON.parse(raw) as McpSession;
  } catch {
    // cache na mile to naya bana lete hain
  }
  const fresh = await createMcpSession(userId, apiKey, fetchImpl);
  if (fresh) {
    await kv.put(key, JSON.stringify(fresh), { expirationTtl: CACHE_TTL_S }).catch(() => undefined);
  }
  return fresh;
}
