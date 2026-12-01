// GET /api/apps?search=&limit=&cursor=  Login zaroori। Composio ke apps ki picker ke liye।
import type { Env } from "../env";
import { authenticate } from "../auth";
import { ApiError } from "../errors";
import { listToolkits, normalizeListInput } from "../composio/toolkits";

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
}

export async function handleApps(request: Request, env: Env): Promise<Response> {
  if (request.method !== "GET") throw new ApiError("invalid_request");
  await authenticate(request, env);
  if (!env.COMPOSIO_API_KEY) return json({ items: [], nextCursor: null, configured: false });

  const url = new URL(request.url);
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
