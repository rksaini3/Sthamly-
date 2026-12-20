// GET /api/apps?role=&search=&limit=&cursor=  : Composio apps ki picker (login zaroori)
// POST /api/apps/connect {slug} : us app ka connect link (login zaroori)
import type { Env } from "../env";
import { authenticate } from "../auth";
import { ApiError } from "../errors";
import { createConnectLink } from "../composio/client";
import { AUTH_CONFIG_ENV, isPlatform } from "../composio/platforms";
import { listToolkits, normalizeListInput } from "../composio/toolkits";
import { fetchToolkitLogo } from "../composio/logo";
import { isToolkitSlug } from "../composio/managedAuth";
import { getMcpSession, getMcpSessionDetailed } from "../composio/mcpSession";
import { callMcpTool } from "../composio/mcpClient";
import { parseConnectResult } from "../composio/connectViaMcp";
import { disconnectToolkit, listActiveToolkits } from "../composio/connections";
import { handleActions } from "./gmail-turn";
import { createSupabase } from "../supabase";

const MAX_BODY_BYTES = 4 * 1024;

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
}

// Logo public hai (koi user data nahi), isliye login se pehle hi.
async function handleLogo(request: Request, env: Env): Promise<Response> {
  if (request.method !== "GET") throw new ApiError("invalid_request");
  const slug = new URL(request.url).searchParams.get("slug") ?? "";
  const logo = env.COMPOSIO_API_KEY ? await fetchToolkitLogo(slug, env.COMPOSIO_API_KEY) : null;
  if (!logo) return new Response(null, { status: 404, headers: { "Cache-Control": "public, max-age=300" } });
  return new Response(logo.body, {
    headers: {
      "Content-Type": logo.contentType,
      "Cache-Control": "public, max-age=86400",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

export async function handleApps(request: Request, env: Env): Promise<Response> {
  const url = new URL(request.url);
  if (url.pathname === "/api/apps/logo") return handleLogo(request, env);

  const user = await authenticate(request, env);
  if (url.pathname === "/api/apps/actions/confirm" || url.pathname === "/api/apps/actions/cancel") {
    return handleActions(request, env, user.id, createSupabase(env));
  }

  if (url.pathname === "/api/apps/connected") {
    if (request.method !== "GET") throw new ApiError("invalid_request");
    if (!env.COMPOSIO_API_KEY) return json({ toolkits: [], configured: false });
    const toolkits = await listActiveToolkits(user.id, env.COMPOSIO_API_KEY);
    return json({ toolkits, configured: true });
  }

  if (url.pathname === "/api/apps/disconnect") {
    if (request.method !== "POST") throw new ApiError("invalid_request");
    const body = (await request.json().catch(() => null)) as { slug?: unknown } | null;
    const slug = typeof body?.slug === "string" ? body.slug : "";
    if (!isToolkitSlug(slug)) throw new ApiError("invalid_request");
    if (!env.COMPOSIO_API_KEY) return json({ ok: false, removed: 0 });
    const removed = await disconnectToolkit(user.id, slug, env.COMPOSIO_API_KEY);
    // Cached MCP session hata do, taaki agli baar tools nayi (bina is app ki) list se bane.
    // Cache key mein scope bhi hota hai, isliye us user ke sabhi mcp_session keys hatate hain.
    const cached = await env.STATE.list({ prefix: `mcp_session:${user.id}` }).catch(() => null);
    for (const k of cached?.keys ?? []) await env.STATE.delete(k.name).catch(() => undefined);
    return json({ ok: true, removed });
  }

  if (url.pathname === "/api/apps/connect") {
    if (request.method !== "POST") throw new ApiError("invalid_request");
    return handleConnect(request, env, user.id);
  }

  if (request.method !== "GET") throw new ApiError("invalid_request");
  if (!env.COMPOSIO_API_KEY) return json({ items: [], nextCursor: null, configured: false });

  const input = normalizeListInput(
    {
      role: url.searchParams.get("role") ?? undefined,
      search: url.searchParams.get("search") ?? undefined,
      limit: url.searchParams.get("limit") ?? undefined,
      cursor: url.searchParams.get("cursor") ?? undefined,
    },
    env.COMPOSIO_API_KEY,
  );
  const page = await listToolkits(input);
  return json({ ...page, configured: true });
}

async function handleConnect(request: Request, env: Env, userId: string): Promise<Response> {
  const length = Number(request.headers.get("Content-Length") ?? "0");
  if (length > MAX_BODY_BYTES) throw new ApiError("invalid_request");
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    throw new ApiError("invalid_request");
  }
  const slug = typeof body === "object" && body !== null ? (body as { slug?: unknown }).slug : undefined;

  if (!env.COMPOSIO_API_KEY) return json({ ok: false, message: "यह सुविधा अभी सेट-अप नहीं हुई है।" });
  if (!isPlatform(slug)) {
    if (!isToolkitSlug(slug)) return json({ ok: false, message: "यह app अभी जोड़ा नहीं जा सकता। जल्द आएगा।" });
    // Store ke alawa baaki apps: Composio MCP ka "add" (API key ya OAuth, jo app ke hisaab se).
    let outcome;
    try {
      const attempt = await getMcpSessionDetailed(env.STATE, userId, env.COMPOSIO_API_KEY);
      const session = attempt.session;
      if (!session) {
        return json({
          ok: false,
          message: `Composio कनेक्शन नहीं बना (कोड: HTTP ${attempt.status}, ${attempt.detail})`,
          code: "session_failed",
        });
      }
      const res = await callMcpTool(session, "COMPOSIO_MANAGE_CONNECTIONS", {
        toolkits: [{ name: String(slug), action: "add" }],
      });
      outcome = parseConnectResult(String(slug), res.data);
    } catch (err) {
      console.error(JSON.stringify({ event: "connect_mcp_exception", slug: String(slug), message: String(err) }));
      return json({ ok: false, message: "कनेक्ट नहीं हो पाया। थोड़ी देर बाद कोशिश करें।", code: "connect_failed" });
    }
    if (outcome.kind === "link") return json({ ok: true, connect_url: outcome.url });
    if (outcome.kind === "setup") return json({ ok: false, message: outcome.message, setup_url: outcome.url });
    return json({ ok: false, message: outcome.message });
  }

  const authConfigId = env[AUTH_CONFIG_ENV[slug]];
  if (!authConfigId) return json({ ok: false, message: `${slug} अभी सेट-अप नहीं हुआ है।` });

  const connectUrl = await createConnectLink({ apiKey: env.COMPOSIO_API_KEY, authConfigId }, userId);
  return json({ ok: true, connect_url: connectUrl });
}
