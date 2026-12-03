// Sthamly MCP endpoint: POST /api/mcp. Login zaroori. Body 64 KB tak.
import type { Env } from "../env";
import { authenticate } from "../auth";
import { ApiError, toErrorResponse } from "../errors";
import { dispatch, type ToolContext } from "../mcp/protocol";

const MAX_BODY_BYTES = 64 * 1024;
// Rol sirf in mein se ho sakta hai. Kuch aur aaye to general.
const ROLE_ALLOWLIST = ["general", "seller", "farmer"] as const;

function roleFrom(request: Request): string {
  const raw = request.headers.get("x-sthamly-role");
  return raw !== null && (ROLE_ALLOWLIST as readonly string[]).includes(raw) ? raw : "general";
}

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
}

export async function handleMcp(request: Request, env: Env): Promise<Response> {
  if (request.method !== "POST") throw new ApiError("invalid_request");
  const user = await authenticate(request, env);

  const length = Number(request.headers.get("Content-Length") ?? "0");
  if (length > MAX_BODY_BYTES) throw new ApiError("invalid_request");

  const text = await request.text();
  if (text.length > MAX_BODY_BYTES) throw new ApiError("invalid_request");

  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return json({ jsonrpc: "2.0", id: null, error: { code: -32700, message: "Parse error" } });
  }

  if (Array.isArray(parsed)) {
    const ctx: ToolContext = { userId: user.id, env, role: roleFrom(request) };
    const replies = (await Promise.all(parsed.map((m) => dispatch(m, ctx)))).filter((r) => r !== null);
    return replies.length === 0 ? new Response(null, { status: 202 }) : json(replies);
  }
  const reply = await dispatch(parsed, { userId: user.id, env, role: roleFrom(request) });
  return reply === null ? new Response(null, { status: 202 }) : json(reply);
}
