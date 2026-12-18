// Sthamly AI worker: sangathan ke sadasya ka is mahine ka usage (admin dashboard ke liye).
// Credits: credit_events (kind=spend). AI requests aur ₹ kharcha: usage_logs. API calls: api-usage.ts.
// Sirf owner/admin dekh sakte hain (route mein check hota hai).

import type { SupabaseClient } from "./supabase";
import { monthStartDay, monthlyCallsForUser } from "./api-usage";
import { API_CALL_INR } from "./spend-cap";

export interface MemberUsage {
  user_id: string;
  credits_spent: number;
  ai_requests: number;
  est_cost_inr: number;
  api_calls: number;
  monthly_cap_inr: number | null;
  spend_inr: number; // AI ₹ + API calls × ₹0.20 (spend-cap.ts ke hisaab se)
}

interface CreditRow {
  user_id: string;
  amount: number;
}

interface LogRow {
  user_id: string;
  estimated_cost_inr: number | null;
}

// Pure jodna: member ke hisaab se. Rows mein jo user member nahi, use chhod diya jaata hai.
export function aggregateMemberUsage(
  memberIds: string[],
  credits: CreditRow[],
  logs: LogRow[],
  apiCalls: Record<string, number>,
  caps: Record<string, number | null> = {},
): MemberUsage[] {
  const map = new Map<string, MemberUsage>();
  for (const id of memberIds) {
    map.set(id, {
      user_id: id,
      credits_spent: 0,
      ai_requests: 0,
      est_cost_inr: 0,
      api_calls: apiCalls[id] ?? 0,
      monthly_cap_inr: caps[id] ?? null,
      spend_inr: 0,
    });
  }
  for (const c of credits) {
    const m = map.get(c.user_id);
    if (m) m.credits_spent += Math.abs(Number(c.amount) || 0);
  }
  for (const l of logs) {
    const m = map.get(l.user_id);
    if (m) {
      m.ai_requests += 1;
      m.est_cost_inr += Number(l.estimated_cost_inr) || 0;
    }
  }
  return [...map.values()].map((m) => {
    const est = Math.round(m.est_cost_inr * 100) / 100;
    return { ...m, est_cost_inr: est, spend_inr: Math.round((est + m.api_calls * API_CALL_INR) * 100) / 100 };
  });
}

export async function orgMonthlyUsage(
  db: SupabaseClient,
  memberIds: string[],
  now: Date,
  caps: Record<string, number | null> = {},
): Promise<MemberUsage[]> {
  if (memberIds.length === 0) return [];
  const inList = `in.(${memberIds.join(",")})`;
  const since = monthStartDay(now);
  const [credits, logs] = await Promise.all([
    db.select<CreditRow>("credit_events", `user_id=${inList}&kind=eq.spend&created_at=gte.${since}&select=user_id,amount`),
    db.select<LogRow>("usage_logs", `user_id=${inList}&created_at=gte.${since}&select=user_id,estimated_cost_inr`),
  ]);
  const apiCalls: Record<string, number> = {};
  for (const id of memberIds) apiCalls[id] = await monthlyCallsForUser(db, id, now);
  return aggregateMemberUsage(memberIds, credits, logs, apiCalls, caps);
}
