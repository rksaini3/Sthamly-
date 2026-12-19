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
  toolkits?: string[],
): Promise<McpSession | null> {
  return (await createMcpSessionDetailed(userId, apiKey, fetchImpl, toolkits)).session;
}

// Session bana to status "ok". Fail par status (HTTP code, ya 0 = network) aur chhota detail.
export interface SessionAttempt {
  session: McpSession | null;
  status: number;
  detail: string;
}

// toolkits: diye ho to session sirf un apps tak seemit (agent ke liye). Khaali = koi app nahi.
export async function getMcpSessionDetailed(
  kv: KVNamespace,
  userId: string,
  apiKey: string,
  fetchImpl: typeof fetch = fetch,
  toolkits?: string[],
): Promise<SessionAttempt> {
  const key = `mcp_session:${userId}${scopeKey(toolkits)}`;
  try {
    const raw = await kv.get(key);
    if (raw) return { session: JSON.parse(raw) as McpSession, status: 200, detail: "cached" };
  } catch {
    // cache na mile to naya bana lete hain
  }
  const { session: fresh, status, detail } = await createMcpSessionDetailed(userId, apiKey, fetchImpl, toolkits);
  if (fresh) {
    await kv.put(key, JSON.stringify(fresh), { expirationTtl: CACHE_TTL_S }).catch(() => undefined);
  }
  return { session: fresh, status, detail };
}

export async function getMcpSession(
  kv: KVNamespace,
  userId: string,
  apiKey: string,
  fetchImpl: typeof fetch = fetch,
  toolkits?: string[],
): Promise<McpSession | null> {
  return (await getMcpSessionDetailed(kv, userId, apiKey, fetchImpl, toolkits)).session;
}

// Cache key: seemit session alag rakhte hain (ek user ke alag agent, alag app-list).
function scopeKey(toolkits: string[] | undefined): string {
  if (toolkits === undefined) return "";
  return `:apps:${[...toolkits].sort().join(",")}`;
}

async function createMcpSessionDetailed(
  userId: string,
  apiKey: string,
  fetchImpl: typeof fetch,
  toolkits?: string[],
): Promise<SessionAttempt> {
  let res: Response;
  // Composio docs: toolkits {enable: [...]} se session seemit hota hai; khaali enable = koi app nahi.
  const payload: Record<string, unknown> = { user_id: userId };
  if (toolkits !== undefined) payload.toolkits = { enable: toolkits };
  try {
    res = await fetchImpl(`${COMPOSIO_BASE.replace("/api/v3", "")}/api/v3.1/tool_router/session`, {
      method: "POST",
      headers: { "x-api-key": apiKey, "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch (err) {
    console.error(JSON.stringify({ event: "mcp_session_network_error", message: String(err) }));
    return { session: null, status: 0, detail: "network" };
  }
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    console.error(JSON.stringify({ event: "mcp_session_failed", status: res.status, body: text.slice(0, 300) }));
    return { session: null, status: res.status, detail: text.slice(0, 80) };
  }
  const body = (await res.json().catch(() => null)) as { mcp?: { url?: unknown; headers?: unknown } } | null;
  const url = body?.mcp?.url;
  if (typeof url !== "string" || !url.startsWith("https://")) {
    // Asli shape ke keys error mein, taaki agla fix sahi ho.
    const keys = body && typeof body === "object" ? Object.keys(body).join(",") : "none";
    console.error(JSON.stringify({ event: "mcp_session_shape", keys }));
    return { session: null, status: res.status, detail: `no_url keys=${keys}`.slice(0, 120) };
  }
  // Headers na hon to project key hi kaafi hai (docs: x-api-key).
  const clean: Record<string, string> = { "x-api-key": apiKey };
  const headers = body?.mcp?.headers;
  if (typeof headers === "object" && headers !== null) {
    for (const [k, v] of Object.entries(headers as Record<string, unknown>)) {
      if (typeof v === "string") clean[k] = v;
    }
  }
  return { session: { url, headers: clean }, status: res.status, detail: "ok" };
}
