// Sthamly AI Worker: API keys ka prabandh (login user ke liye).
// GET /api/keys: meri keys (plain key kabhi nahi). POST /api/keys {name}: nayi key, plain key ek baar.
// DELETE /api/keys/:id: key band (revoke). Sab user ki apni keys tak seemit.
import type { Env } from "../env";
import { authenticate, type AuthUser } from "../auth";
import { createSupabase } from "../supabase";
import { sha256Hex, randomKey } from "../optimizer/keys";
import { loadSubscription } from "../plan";
import { monthlyApiCapFor, monthlyCallsForUser } from "../api-usage";
import { walletBalancePaise } from "../api-wallet";

const MAX_KEYS_PER_USER = 5;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function json(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json; charset=utf-8" } });
}

export async function handleApiKeys(request: Request, env: Env): Promise<Response> {
  let user: AuthUser;
  try {
    user = await authenticate(request, env);
  } catch {
    return json(401, { error: { code: "unauthenticated", message: "Login zaroori hai." } });
  }
  const db = createSupabase(env);
  const url = new URL(request.url);
  const idMatch = url.pathname.match(/^\/api\/keys\/([^/]+)$/);

  if (request.method === "GET" && url.pathname === "/api/keys") {
    const rows = await db.select<Record<string, unknown>>(
      "api_keys",
      `user_id=eq.${user.id}&revoked_at=is.null&select=id,name,key_prefix,created_at,last_used_at&order=created_at.desc`,
    );
    const sub = await loadSubscription(db, user.id);
    const cap = monthlyApiCapFor(sub.plan);
    const used = await monthlyCallsForUser(db, user.id, new Date());
    const walletPaise = await walletBalancePaise(db, user.id);
    return json(200, { keys: rows, monthly: { plan: sub.plan, used, cap }, wallet_paise: walletPaise });
  }

  if (request.method === "POST" && url.pathname === "/api/keys") {
    const body = (await request.json().catch(() => null)) as { name?: unknown } | null;
    const name = typeof body?.name === "string" ? body.name.trim() : "";
    if (name.length < 1 || name.length > 60) {
      return json(400, { error: { code: "bad_request", message: "Naam 1 se 60 akshar ka ho." } });
    }
    const existing = await db.select<{ id: string }>("api_keys", `user_id=eq.${user.id}&revoked_at=is.null&select=id`);
    if (existing.length >= MAX_KEYS_PER_USER) {
      return json(400, { error: { code: "limit", message: `Ek user ke ${MAX_KEYS_PER_USER} se zyada active keys nahi hote.` } });
    }
    const plain = randomKey();
    const hash = await sha256Hex(plain);
    const rows = await db.insert<{ id: string; created_at: string }>("api_keys", {
      user_id: user.id,
      name,
      key_prefix: plain.slice(0, 12),
      key_hash: hash,
    });
    // Plain key sirf is jawab mein; database mein sirf hash hai.
    return json(200, { key: plain, id: rows[0]?.id, name, key_prefix: plain.slice(0, 12) });
  }

  if (request.method === "DELETE" && idMatch) {
    const id = idMatch[1] ?? "";
    if (!UUID_RE.test(id)) return json(400, { error: { code: "bad_request", message: "Key id galat hai." } });
    const rows = await db.update<{ id: string }>(
      "api_keys",
      `id=eq.${id}&user_id=eq.${user.id}&revoked_at=is.null`,
      { revoked_at: new Date().toISOString() },
    );
    if (rows.length === 0) return json(404, { error: { code: "not_found", message: "Key nahi mili." } });
    return json(200, { ok: true });
  }

  return json(405, { error: { code: "method_not_allowed", message: "Ye method allowed nahi hai." } });
}
