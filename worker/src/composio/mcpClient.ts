// Sthamly worker: Composio ke MCP server se baat (JSON-RPC over HTTP). Response JSON ya SSE dono aate hain.

import type { McpSession } from "./mcpSession";

const TIMEOUT_MS = 15000;

export interface McpTool {
  name: string;
  description: string;
  inputSchema: Record<string, unknown>;
}

// Response body se JSON-RPC message nikalna (JSON ya "data:" wali SSE line).
export function parseRpcBody(text: string): { result?: unknown; error?: unknown } | null {
  const trimmed = text.trim();
  if (trimmed.startsWith("{")) {
    try {
      return JSON.parse(trimmed) as { result?: unknown; error?: unknown };
    } catch {
      return null;
    }
  }
  for (const line of trimmed.split("\n")) {
    if (!line.startsWith("data:")) continue;
    try {
      return JSON.parse(line.slice(5).trim()) as { result?: unknown; error?: unknown };
    } catch {
      continue;
    }
  }
  return null;
}

async function rpc(
  session: McpSession,
  method: string,
  params: Record<string, unknown>,
  id: number,
  fetchImpl: typeof fetch,
): Promise<{ result?: unknown; error?: unknown } | null> {
  let res: Response;
  try {
    res = await fetchImpl(session.url, {
      method: "POST",
      headers: {
        ...session.headers,
        "Content-Type": "application/json",
        Accept: "application/json, text/event-stream",
      },
      body: JSON.stringify({ jsonrpc: "2.0", id, method, params }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch {
    return null;
  }
  if (!res.ok) return null;
  return parseRpcBody(await res.text());
}

// Tools ki list (Composio ke meta tools, jaise search, execute, connect).
export async function listMcpTools(session: McpSession, fetchImpl: typeof fetch = fetch): Promise<McpTool[]> {
  const init = await rpc(session, "initialize", {
    protocolVersion: "2025-06-18",
    capabilities: {},
    clientInfo: { name: "sthamly", version: "1.0" },
  }, 1, fetchImpl);
  if (!init || init.error) return [];
  const list = await rpc(session, "tools/list", {}, 2, fetchImpl);
  const tools = (list?.result as { tools?: unknown } | undefined)?.tools;
  if (!Array.isArray(tools)) return [];
  const out: McpTool[] = [];
  for (const t of tools) {
    if (typeof t !== "object" || t === null) continue;
    const x = t as { name?: unknown; description?: unknown; inputSchema?: unknown };
    if (typeof x.name !== "string") continue;
    out.push({
      name: x.name,
      description: typeof x.description === "string" ? x.description.slice(0, 300) : "",
      inputSchema:
        typeof x.inputSchema === "object" && x.inputSchema !== null
          ? (x.inputSchema as Record<string, unknown>)
          : { type: "object", properties: {} },
    });
  }
  return out;
}

// Ek tool chalana. Error par ok=false (throw nahi).
export async function callMcpTool(
  session: McpSession,
  name: string,
  args: Record<string, unknown>,
  fetchImpl: typeof fetch = fetch,
): Promise<{ ok: boolean; data: unknown; error: string | null }> {
  const res = await rpc(session, "tools/call", { name, arguments: args }, 3, fetchImpl);
  if (!res) return { ok: false, data: null, error: "provider_unavailable" };
  if (res.error) return { ok: false, data: null, error: "tool_failed" };
  const result = res.result as { isError?: unknown; content?: unknown } | undefined;
  if (result?.isError === true) return { ok: false, data: result.content ?? null, error: "tool_failed" };
  return { ok: true, data: result?.content ?? result ?? null, error: null };
}
