// Sthamly AI Worker: sālana (yearly) plan ke mahine ke credits.
// Razorpay sālana plan saal mein ek hi baar charge karta hai, par credits har mahine milte hain.
// Ref mein user aur mahina hai, isliye ek mahine ke credits ek hi baar jaate hain, chahe webhook ya cron dono chalein.

import type { Env } from "./env";
import { grantPlanCredits, monthlyCreditsFor } from "./credits";
import { createSupabase } from "./supabase";

// Mahine ka ref (UTC). Webhook aur cron dono isi function se ref banate hain.
export function yearlyMonthRef(userId: string, now: Date): string {
  const ym = `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, "0")}`;
  return `yearly:${userId}:${ym}`;
}

interface YearlyRow {
  user_id: string;
  plan: string;
}

// Cron: chalu sālana subscribers ko is mahine ke plan credits dena. Har run par chalta hai; ref ki wajah se dobara nahi jorta.
// Ek user ke error se baaki nahi ruku. Kitne users ke liye koshish hui, wo lautata hai.
export async function grantYearlyMonthlyCredits(env: Env, now: Date = new Date()): Promise<number> {
  const db = createSupabase(env);
  const rows = await db.select<YearlyRow>(
    "subscriptions",
    `billing_cycle=eq.yearly&status=eq.active&current_period_end=gt.${encodeURIComponent(now.toISOString())}&select=user_id,plan&limit=500`,
  );
  let processed = 0;
  for (const row of rows) {
    try {
      const amount = await monthlyCreditsFor(db, row.plan);
      if (amount <= 0) continue;
      await grantPlanCredits(db, row.user_id, amount, yearlyMonthRef(row.user_id, now));
      processed += 1;
    } catch (err) {
      console.error(JSON.stringify({ event: "yearly_credit_failed", name: err instanceof Error ? err.name : "unknown" }));
    }
  }
  return processed;
}
