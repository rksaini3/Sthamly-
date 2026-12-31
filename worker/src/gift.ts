// Sthamly AI Worker: gift code (naye saal ka). Code daalne par credits balance mein jud jaate hain.
// Har user ek hi baar le sakta hai (ref fixed hai: gift:<code>:<user>, isliye dobara nahi jorte).
// Expiry code mein check hoti hai. Kul kitne log le sakte hain, ye abhi enforce NAHI hota (DB side cap alag kaam hai).

import type { AuthUser } from "./auth";
import type { Env } from "./env";
import { ApiError } from "./errors";
import { grantTopupCredits } from "./credits";
import { createSupabase } from "./supabase";

export interface GiftCode {
  code: string;
  credits: number;
  // ISO time (IST). Iske baad code nahi chalega.
  expiresAt: string;
}

// Naye saal ka gift: 100 credits (lagbhag 4 tasveer, booster ke bhav par ~₹33 ka).
export const GIFT_CODES: readonly GiftCode[] = [
  { code: "HAPPYNEW2027", credits: 100, expiresAt: "2027-01-15T23:59:59+05:30" },
];

export type GiftResult = "ok" | "invalid" | "expired";

export function findGift(raw: string, now: Date = new Date(), list: readonly GiftCode[] = GIFT_CODES): { gift: GiftCode | null; result: GiftResult } {
  const wanted = raw.trim().toUpperCase();
  const gift = list.find((g) => g.code === wanted) ?? null;
  if (!gift) return { gift: null, result: "invalid" };
  if (now.getTime() > Date.parse(gift.expiresAt)) return { gift, result: "expired" };
  return { gift, result: "ok" };
}

export function giftMessage(result: GiftResult, credits = 0): string {
  switch (result) {
    case "ok":
      return `बधाई! आपके खाते में ${credits} credits जुड़ गए हैं।`;
    case "invalid":
      return "यह कूपन सही नहीं है।";
    case "expired":
      return "इस कूपन की तारीख निकल चुकी है।";
  }
}

export async function handleGiftRedeem(request: Request, env: Env, user: AuthUser): Promise<Response> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    throw new ApiError("invalid_request");
  }
  const raw = (body as { code?: unknown } | null)?.code;
  if (typeof raw !== "string" || raw.trim().length < 3 || raw.trim().length > 32) {
    throw new ApiError("invalid_request");
  }
  const { gift, result } = findGift(raw);
  if (!gift || result !== "ok") {
    return json({ status: result, credits: 0, message: giftMessage(result) });
  }
  const db = createSupabase(env);
  await grantTopupCredits(db, user.id, gift.credits, `gift:${gift.code}:${user.id}`);
  return json({ status: "ok", credits: gift.credits, message: giftMessage("ok", gift.credits) });
}

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json; charset=utf-8" } });
}
