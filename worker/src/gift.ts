// Sthamly AI Worker: naye saal ka gift code. Code daalne par credits balance mein jud jaate hain।
// Cap, expiry aur "ek user ek baar" database function (sthamly_v3.redeem_gift) mein lock ke saath check hote hain।
// Credits yahan jodte hain, ref gift:<code>:<user> ke saath (dobara nahi jurte)।

import type { AuthUser } from "./auth";
import type { Env } from "./env";
import { ApiError } from "./errors";
import { grantTopupCredits } from "./credits";
import { createSupabase } from "./supabase";

export type GiftStatus = "ok" | "invalid" | "expired" | "exhausted" | "already";

export interface GiftRedeemResult {
  status: GiftStatus;
  credits: number;
}

// Hindi message. Kisi company ka naam nahi.
export function giftMessage(status: GiftStatus, credits = 0): string {
  switch (status) {
    case "ok":
      return `बधाई! आपके खाते में ${credits} credits जुड़ गए हैं।`;
    case "invalid":
      return "यह कूपन सही नहीं है।";
    case "expired":
      return "इस कूपन की तारीख निकल चुकी है।";
    case "exhausted":
      return "इस कूपन की सीमा पूरी हो चुकी है।";
    case "already":
      return "यह कूपन आप पहले ही इस्तेमाल कर चुके हैं।";
  }
}

// Chhote-bade letters ka farq nahi, aas-paas ki jagah hatao.
export function normalizeGiftCode(raw: unknown): string {
  if (typeof raw !== "string") throw new ApiError("invalid_request");
  const code = raw.trim().toUpperCase();
  if (code.length < 3 || code.length > 32) throw new ApiError("invalid_request");
  return code;
}

export async function handleGiftRedeem(request: Request, env: Env, user: AuthUser): Promise<Response> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    throw new ApiError("invalid_request");
  }
  const code = normalizeGiftCode((body as { code?: unknown } | null)?.code);
  const db = createSupabase(env);

  const result = await db.rpc<GiftRedeemResult>("redeem_gift", { p_code: code, p_user: user.id });
  if (result.status !== "ok") {
    return json({ status: result.status, credits: 0, message: giftMessage(result.status) });
  }
  await grantTopupCredits(db, user.id, result.credits, `gift:${code}:${user.id}`);
  return json({ status: "ok", credits: result.credits, message: giftMessage("ok", result.credits) });
}

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json; charset=utf-8" } });
}
