// GET /api/apps?role=&search=&limit=&cursor=  : Composio apps ki picker (login zaroori)
// POST /api/apps/connect {slug} : us app ka connect link (login zaroori)
import type { Env } from "../env";
import { authenticate } from "../auth";
import { ApiError } from "../errors";
import { createConnectLink } from "../composio/client";
import { AUTH_CONFIG_ENV, isPlatform } from "../composio/platforms";
import { listToolkits, normalizeListInput } from "../composio/toolkits";

const MAX_BODY_BYTES = 4 * 1024;

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
}

export async function handleApps(request: Request, env: Env): Promise<Response> {
  const user = await authenticate(request, env);
  const url = new URL(request.url);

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
  if (!isPlatform(slug)) return json({ ok: false, message: "यह app अभी जोड़ा नहीं जा सकता। जल्द आएगा।" });

  const authConfigId = env[AUTH_CONFIG_ENV[slug]];
  if (!authConfigId) return json({ ok: false, message: `${slug} अभी सेट-अप नहीं हुआ है।` });

  const connectUrl = await createConnectLink({ apiKey: env.COMPOSIO_API_KEY, authConfigId }, userId);
  return json({ ok: true, connect_url: connectUrl });
}
