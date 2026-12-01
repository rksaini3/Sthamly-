// Sthamly AI Worker: /api/push
//   GET    /api/push/config        VAPID public key (login zaroori nahi)
//   POST   /api/push/subscribe     { endpoint, keys: { p256dh, auth } } is device ki subscription save karein
//   DELETE /api/push/subscribe     { endpoint } subscription hatayein
// Subscription hamesha login user ki hoti hai, aur RLS ke saath bhi user sirf apni dekh sake.

import { authenticate } from "../auth";
import { loadConfig, type Env } from "../env";
import { ApiError, toErrorResponse } from "../errors";
import { createSupabase } from "../supabase";

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" },
  });
}

async function readBody(request: Request): Promise<Record<string, unknown>> {
  let parsed: unknown;
  try {
    parsed = await request.json();
  } catch {
    throw new ApiError("invalid_request", "अनुरोध सही नहीं है।");
  }
  if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
    throw new ApiError("invalid_request", "अनुरोध सही नहीं है।");
  }
  return parsed as Record<string, unknown>;
}

export async function handlePush(request: Request, env: Env): Promise<Response> {
  const traceId = crypto.randomUUID();
  try {
    loadConfig(env);
    const url = new URL(request.url);

    if (url.pathname === "/api/push/config" && request.method === "GET") {
      if (!env.VAPID_PUBLIC_KEY) throw new ApiError("invalid_request", "सूचनाएँ अभी उपलब्ध नहीं हैं।");
      return json({ publicKey: env.VAPID_PUBLIC_KEY });
    }

    if (url.pathname !== "/api/push/subscribe") throw new ApiError("invalid_request", "रास्ता नहीं मिला।");
    const user = await authenticate(request, env);
    const db = createSupabase(env);
    const body = await readBody(request);

    const endpoint = body.endpoint;
    const keys = body.keys as Record<string, unknown> | undefined;
    if (typeof endpoint !== "string" || !endpoint.startsWith("https://") || endpoint.length > 2048) {
      throw new ApiError("invalid_request", "सूचना का पता सही नहीं है।");
    }

    if (request.method === "POST") {
      if (!keys || typeof keys.p256dh !== "string" || typeof keys.auth !== "string" || keys.p256dh.length > 200 || keys.auth.length > 100) {
        throw new ApiError("invalid_request", "सूचना की जानकारी अधूरी है।");
      }
      await db.insert(
        "push_subscriptions",
        {
          user_id: user.id,
          endpoint,
          p256dh: keys.p256dh,
          auth: keys.auth,
          user_agent: (request.headers.get("User-Agent") ?? "").slice(0, 300) || null,
          last_seen_at: new Date().toISOString(),
        },
        { onConflict: "endpoint", conflict: "merge" },
      );
      return json({ ok: true });
    }

    if (request.method === "DELETE") {
      await db.delete("push_subscriptions", `user_id=eq.${user.id}&endpoint=eq.${encodeURIComponent(endpoint)}`);
      return json({ ok: true });
    }

    throw new ApiError("invalid_request", "रास्ता नहीं मिला।");
  } catch (err) {
    return toErrorResponse(err, traceId);
  }
}
