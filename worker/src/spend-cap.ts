// Sthamly AI worker: sangathan ke sadasya ki mahine ki ₹ seema.
// Kharcha = AI ka anumaanit ₹ (usage_logs) + API calls × ₹0.20 (is mahine). Seema poori hone par AI aur API dono rukte hain.
// Seema null ho to koi rok nahi. Seema sirf sangathan ke sadasya par lagti hai.

import type { SupabaseClient } from "./supabase";
import { ApiError } from "./errors";
import { monthStartDay } from "./api-usage";

export const API_CALL_INR = 0.2;

// Is mahine ka kharcha: running total (member_spend). AI ka ₹ trigger se aata hai, API call ka ₹ addApiSpend se.
export async function memberSpendInr(db: SupabaseClient, userId: string, now: Date): Promise<number> {
  const rows = await db.select<{ spend_inr: number }>(
    "member_spend",
    `user_id=eq.${userId}&month=eq.${monthStartDay(now)}&select=spend_inr`,
  );
  return Math.round(Number(rows[0]?.spend_inr ?? 0) * 100) / 100;
}

// Har API call ka ₹0.20 sadasya ke khate mein (sirf sangathan ke sadasya ke liye DB karta hai).
export async function addApiSpend(db: SupabaseClient, userId: string): Promise<void> {
  await db.rpc<null>("member_spend_add", { p_user: userId, p_inr: API_CALL_INR });
}

// Sadasya ki seema khatam ho chuki ho to ApiError. Non-member ya seema na ho to kuch nahi.
export async function enforceMemberCap(db: SupabaseClient, userId: string, now: Date = new Date()): Promise<void> {
  const rows = await db.select<{ monthly_cap_inr: number | null }>(
    "org_members",
    `user_id=eq.${userId}&select=monthly_cap_inr`,
  );
  const cap = rows[0]?.monthly_cap_inr;
  if (cap === null || cap === undefined) return;
  const spent = await memberSpendInr(db, userId, now);
  if (spent >= Number(cap)) {
    throw new ApiError(
      "rate_limited",
      `इस महीने की ₹${Number(cap)} सीमा पूरी हो गई है। अगले महीने फिर शुरू होगी, या संगठन का मालिक सीमा बढ़ा सकता है।`,
    );
  }
}

// Owner/admin ke liye: seema valid hai ya nahi.
export function parseCap(value: unknown): number | null {
  if (value === null) return null;
  if (typeof value !== "number" || !Number.isFinite(value) || value < 0 || value > 1_000_000) {
    throw new ApiError("invalid_request", "सीमा ₹0 से ₹10,00,000 के बीच हो, या खाली (कोई सीमा नहीं)।");
  }
  return Math.round(value * 100) / 100;
}
