// Sthamly AI Worker: FOUNDER100 coupon (pehle 100 users ko Basic trial) aur referral (dono ko booster credits).
// Sab ginti aur sabhi check database function (sthamly_v3.redeem_promo, claim_referral) mein hote hain, taaki race condition na ho.
// Trial ka plan "subscriptions" mein status "trial" ke saath jaata hai, aur end date par apne-aap band (lazy check, cron nahi).

import type { AuthUser } from "./auth";
import type { Env } from "./env";
import { ApiError } from "./errors";
import { grantPlanCredits, grantTopupCredits, monthlyCreditsFor } from "./credits";
import { createSupabase } from "./supabase";
import { TIER_TO_DB_PLAN } from "./tiers";

// Referral ka inaam: dono ko booster credits (kabhi expire nahi hote).
export const REFERRAL_REWARD_CREDITS = 300;

export type PromoResult = "ok" | "invalid" | "exhausted" | "already" | "has_plan";

// Hindi message. Kisi company ka naam nahi.
export function promoMessage(result: PromoResult): string {
  switch (result) {
    case "ok":
      return "बधाई! Founding Member trial चालू हो गया है।";
    case "invalid":
      return "यह कूपन सही नहीं है।";
    case "exhausted":
      return "यह कूपन की सीमा पूरी हो चुकी है।";
    case "already":
      return "यह कूपन आप पहले ही इस्तेमाल कर चुके हैं।";
    case "has_plan":
      return "आपके पास पहले से चालू प्लान है।";
  }
}

// Trial ab bhi chal raha hai? (status trial aur end date abhi baaki)
export function trialIsLive(status: string, periodEnd: string | null, now: Date): boolean {
  if (status !== "trial" || periodEnd === null) return false;
  return Date.parse(periodEnd) > now.getTime();
}

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json; charset=utf-8" } });
}

async function readJson(request: Request): Promise<Record<string, unknown>> {
  try {
    const parsed: unknown = await request.json();
    if (parsed !== null && typeof parsed === "object" && !Array.isArray(parsed)) {
      return parsed as Record<string, unknown>;
    }
  } catch {
    // Neeche ApiError ban jaayega.
  }
  throw new ApiError("invalid_request");
}

function cleanCode(raw: unknown): string {
  if (typeof raw !== "string") throw new ApiError("invalid_request");
  const code = raw.trim().toUpperCase();
  if (code.length < 3 || code.length > 32) throw new ApiError("invalid_request");
  return code;
}

// POST /api/billing/promo  { "code": "FOUNDER100" }
export async function handlePromo(request: Request, env: Env, user: AuthUser): Promise<Response> {
  const body = await readJson(request);
  const code = cleanCode(body.code);
  const db = createSupabase(env);

  const result = await db.rpc<PromoResult>("redeem_promo", { p_code: code, p_user: user.id });
  if (result === "ok") {
    const credits = await monthlyCreditsFor(db, TIER_TO_DB_PLAN.basic);
    // Ref user aur code se hai, isliye dobara chalne par double grant nahi hota.
    await grantPlanCredits(db, user.id, credits, `promo:${code}:${user.id}`);
  }
  return json({ status: result, message: promoMessage(result) });
}

// GET /api/billing/referral: user ka code aur share link.
export async function handleReferralCode(env: Env, user: AuthUser): Promise<Response> {
  const db = createSupabase(env);
  const code = await db.rpc<string>("referral_code_for", { p_user: user.id });
  return json({ code, reward_credits: REFERRAL_REWARD_CREDITS, link: `https://sthamly.com/login?ref=${code}` });
}

// POST /api/billing/referral/claim  { "code": "ABC123" }
// Naya user phone pakka karne ke baad ye call karta hai. Phone pakka na ho to inaam nahi.
export async function handleReferralClaim(request: Request, env: Env, user: AuthUser): Promise<Response> {
  if (!user.phone) {
    throw new ApiError("invalid_request", "पहले अपना मोबाइल नंबर पक्का करें।");
  }
  const body = await readJson(request);
  const code = cleanCode(body.code);
  const db = createSupabase(env);

  const result = await db.rpc<{ status: string; referrer: string | null }>("claim_referral", {
    p_code: code,
    p_user: user.id,
  });
  if (result.status !== "ok" || !result.referrer) {
    return json({ status: result.status, reward_credits: 0 });
  }
  // Dono taraf ke grant ka ref alag hai, aur ek hi referral ke liye ek hi baar.
  await grantTopupCredits(db, result.referrer, REFERRAL_REWARD_CREDITS, `referral:${user.id}:referrer`);
  await grantTopupCredits(db, user.id, REFERRAL_REWARD_CREDITS, `referral:${user.id}:referred`);
  return json({ status: "ok", reward_credits: REFERRAL_REWARD_CREDITS });
}
