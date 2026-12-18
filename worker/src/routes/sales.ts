// Sthamly AI worker: Enterprise "Contact sales" form. POST /api/contact-sales (login zaroori nahi).
// Lead sthamly_v3.sales_leads mein jaati hai. Ek IP se ghante mein 5 se zyada nahi (spam se bachav).
import type { Env } from "../env";
import { createSupabase } from "../supabase";
import { ApiError } from "../errors";
import { sendSalesAlert } from "../sales-alert";

const PER_HOUR = 5;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function clip(value: unknown, max: number): string | null {
  if (typeof value !== "string") return null;
  const v = value.trim();
  return v.length === 0 ? null : v.slice(0, max);
}

export async function handleContactSales(request: Request, env: Env): Promise<Response> {
  if (request.method !== "POST") throw new ApiError("invalid_request", "Sirf POST allowed hai।");
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body || typeof body !== "object") throw new ApiError("invalid_request", "Form ka data galat hai।");

  const name = clip(body.name, 120);
  const email = clip(body.email, 254);
  if (!name) throw new ApiError("invalid_request", "नाम लिखें।");
  if (!email || !EMAIL_RE.test(email)) throw new ApiError("invalid_request", "सही ईमेल लिखें।");

  const ip = request.headers.get("cf-connecting-ip") ?? "unknown";
  const hour = Math.floor(Date.now() / 3_600_000);
  const k = `sales:${ip}:${hour}`;
  const used = Number((await env.STATE.get(k)) ?? "0");
  if (used >= PER_HOUR) throw new ApiError("rate_limited", "बहुत सारे अनुरोध हो गए हैं। थोड़ी देर बाद कोशिश करें।");
  await env.STATE.put(k, String(used + 1), { expirationTtl: 7200 });

  const db = createSupabase(env);
  const lead = {
    name,
    email,
    company: clip(body.company, 160),
    team_size: clip(body.team_size, 40),
    message: clip(body.message, 2000),
  };
  await db.insert("sales_leads", lead);
  // Alert fail ho to bhi lead save hai; form ka jawab OK hi rahega.
  await sendSalesAlert(env, lead);
  return new Response(JSON.stringify({ ok: true }), { status: 200, headers: { "content-type": "application/json; charset=utf-8" } });
}

