// Sthamly AI worker: API calls ka mahine ka hisaab aur plan ki limit.
// Calls ka roz ka count api_usage table mein hai (consume_api_call RPC). Yahan usi se mahina jodte hain.
// Limits ke numbers default hain; badalne ho to sirf MONTHLY_API_CALLS badlein.

import type { SupabaseClient } from "./supabase";

// Ye plans mahine ki calls lete hain. Baaki plans par sirf roz ki limit (optimize-api DAILY_LIMIT) lagti hai.
export const MONTHLY_API_CALLS: Record<string, number> = {
  pro: 5000,
  super: 20000,
};

export function monthlyApiCapFor(plan: string): number | null {
  return MONTHLY_API_CALLS[plan] ?? null;
}

// Mahine ka pehla din (UTC), jaise 2026-12-01.
export function monthStartDay(now: Date): string {
  const y = now.getUTCFullYear();
  const m = String(now.getUTCMonth() + 1).padStart(2, "0");
  return `${y}-${m}-01`;
}

// User ki sabhi keys ki calls is mahine ki (revoked keys bhi ginti mein, ki limit ko chhupaya na ja sake).
export async function monthlyCallsForUser(db: SupabaseClient, userId: string, now: Date): Promise<number> {
  const keys = await db.select<{ id: string }>("api_keys", `user_id=eq.${userId}&select=id`);
  if (keys.length === 0) return 0;
  const ids = keys.map((k) => k.id).join(",");
  const rows = await db.select<{ calls: number }>(
    "api_usage",
    `key_id=in.(${ids})&day=gte.${monthStartDay(now)}&select=calls`,
  );
  return rows.reduce((sum, r) => sum + (Number(r.calls) || 0), 0);
}
