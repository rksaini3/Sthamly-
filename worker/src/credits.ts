// Sthamly AI Worker: credits (ek currency: chat, tasveer, aur aage ke sab features).
// Balance aur badlav database ke functions se hote hain (migration 0003_credits.sql).
// Pehle check (assertCredits), kaam successful hone par kharch (spendCredits).
// Charge ref unique hota hai (request id), isliye retry se double charge nahi hota.

import { ApiError } from "./errors";
import { capFor, FREE_ANSWERS_PER_WINDOW, WINDOW_MS, windowVerdict } from "./window-cap";
import type { SupabaseClient } from "./supabase";

// Ek cheez ki kimat credits mein. Ye Sthamly ki price table se match karti hain.
export const CREDITS_CHAT = 1;
// Live search (🔍) ka alag charge: jab khoj sach mein chali aur jawab mila, tab. Kul ⚡2.
export const CREDITS_LIVE_EXTRA = 1;
// Tasveer: ₹3.5 ki lagat (Gemini, ~$0.039). 25 credit: roz ke free credit (50) mein 2 tasveer.
// Basic ₹8.97, Pro ₹4.98, Super ₹3.75 (credit ki kimat plan ke hisaab se). Booster ₹9.90. 10 par ghata tha.
export const CREDITS_IMAGE = 25;
// Card (HTML -> PNG, Browser Rendering): image ka 1/10. Sasta hai, isliye zyada cards bane aur share ho.
export const CREDITS_CARD = 3;
// Welcome credits: naye free user ko ek hi baar (wallet banne par). Ref fixed hai (welcome:<user>), isliye dobara nahi milte.
export const WELCOME_CREDITS = 25;

// Roz ke free credits (50 = 2 tasveer): free user ka plan-balance har din (IST) kam se kam itna ho jaata hai. Jama nahi hote:
// 50 se zyada balance ho to kuch nahi milta. Paid plan par lagu nahi.
// Har IST din sabko itne credit tak bharte hain (bachche hue credit kam hon to hi). Pehle 30 tha, us se pehle 10.
export const DAILY_FREE_CREDITS = 50;

export interface Balance {
  plan: number;
  topup: number;
  total: number;
}

interface WalletRow {
  plan_balance: number;
  topup_balance: number;
}

interface SpendRow {
  ok: boolean;
  plan_left: number;
  topup_left: number;
}

// Balance padhta hai. Wallet na ho to null.
export async function getBalance(db: SupabaseClient, userId: string): Promise<Balance | null> {
  const rows = await db.select<WalletRow>(
    "credit_wallets",
    `user_id=eq.${userId}&select=plan_balance,topup_balance`,
  );
  const row = rows[0];
  if (!row) return null;
  return {
    plan: row.plan_balance,
    topup: row.topup_balance,
    total: row.plan_balance + row.topup_balance,
  };
}

// Pehli baar wallet banata hai, welcome credits ke saath. Ek user ke liye ek hi baar (ref fixed hai).
export async function ensureWallet(db: SupabaseClient, userId: string): Promise<void> {
  if (WELCOME_CREDITS <= 0) return;
  const existing = await getBalance(db, userId);
  if (existing !== null) return;
  await db.rpc<number>("grant_plan_credits", {
    p_user: userId,
    p_amount: WELCOME_CREDITS,
    p_ref: `welcome:${userId}`,
  });
}

// IST ki aaj ki tareekh (YYYY-MM-DD). Roz ka ref isi se banta hai, isliye ek din mein ek hi baar milta hai.
export function istDay(now: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(now);
}

// Free user ko aaj ke free credits. Sirf tab jab wallet ban chuka ho (naye user ko welcome credits milte hain).
// Ref din ke hisaab se fixed hai: din mein kitni bhi baar chale, credits ek hi baar jaate hain.
export async function grantDailyFree(db: SupabaseClient, userId: string, now: Date = new Date()): Promise<void> {
  if (DAILY_FREE_CREDITS <= 0) return;
  const balance = await getBalance(db, userId);
  if (balance === null) return;
  const need = DAILY_FREE_CREDITS - balance.plan;
  if (need <= 0) return;
  try {
    await db.rpc<number>("grant_plan_credits", {
      p_user: userId,
      p_amount: need,
      p_ref: `daily:${userId}:${istDay(now)}`,
    });
  } catch {
    // Credits na mile to bhi kaam na rukey; agli baar phir koshish hogi.
  }
}

// Kaam shuru karne se pehle. Do rasta:
// 1) Kaafi credits hain (plan ya booster): credits se chalega; paid plan par 5 ghante ki seema bhi lagegi.
// 2) Credits nahi: paid ko 'credits_exhausted'. Free ko credits nahi, balki free seema (5 ghante mein FREE_ANSWERS_PER_WINDOW jawab).
export async function assertCredits(
  db: SupabaseClient,
  userId: string,
  needed: number,
): Promise<void> {
  let balance = await getBalance(db, userId);
  const plan = await paidPlanOf(db, userId);
  // Naya free user (wallet hi nahi): welcome credits ek baar dein, phir balance padhein.
  if (balance === null && plan === null) {
    await ensureWallet(db, userId);
    balance = await getBalance(db, userId);
  }
  if (plan === null && balance !== null && balance.total < needed) {
    await grantDailyFree(db, userId);
    balance = await getBalance(db, userId);
  }
  if (balance !== null && balance.total >= needed) {
    if (plan !== null) await assertRollingWindow(db, userId, plan, needed);
    return;
  }
  if (plan !== null) throw new ApiError("credits_exhausted");
  await assertFreeAllowance(db, userId);
}

// Chat ki 5 ghante ki seema (jawab ki ginti). Plan ke hisaab se: free 30, basic 40, pro 100, super 250.
// Chat ab credit nahi katti; seema yahi lagti hai, aur daily token seema alag se (plan.ts) lagti hai.
export const CHAT_ANSWERS_PER_WINDOW: Record<string, number> = {
  free: FREE_ANSWERS_PER_WINDOW,
  plus: 40,
  pro: 100,
  super: 250,
};

export async function assertChatAllowance(db: SupabaseClient, userId: string): Promise<void> {
  const plan = await paidPlanOf(db, userId);
  const limit = (plan !== null ? CHAT_ANSWERS_PER_WINDOW[plan] : undefined) ?? FREE_ANSWERS_PER_WINDOW;
  await assertWindowAnswers(db, userId, limit);
}

// Free plan: 5 ghante mein itne jawab. Ginti usage_logs se, sirf feature 'chat' (tasveer/voice nahi).
async function assertFreeAllowance(db: SupabaseClient, userId: string): Promise<void> {
  await assertWindowAnswers(db, userId, FREE_ANSWERS_PER_WINDOW);
}

// UI ke liye: is 5 ghante ki window mein kitne jawab ho chuke, seema kitni, aur kab khulega.
export interface ChatWindowStatus {
  used: number;
  limit: number;
  reset_at: string | null;
}

export async function chatWindowStatus(db: SupabaseClient, userId: string, plan: string): Promise<ChatWindowStatus> {
  const limit = CHAT_ANSWERS_PER_WINDOW[plan] ?? FREE_ANSWERS_PER_WINDOW;
  const since = new Date(Date.now() - WINDOW_MS).toISOString();
  const rows = await db.select<{ created_at: string }>(
    "usage_logs",
    `user_id=eq.${userId}&feature=eq.chat&created_at=gt.${encodeURIComponent(since)}&select=created_at&order=created_at.asc&limit=${limit}`,
  );
  const oldest = rows[0];
  const resetMs = oldest ? Date.parse(oldest.created_at) + WINDOW_MS : NaN;
  return {
    used: rows.length,
    limit,
    reset_at: rows.length > 0 && !Number.isNaN(resetMs) ? new Date(resetMs).toISOString() : null,
  };
}

// Chat ki 5 ghante wali jawab-seema band hai (sab plans ke liye). Roz ka token कोटा और roz ka budget ab bhi lagte hain.
// Wapas lana ho to ye false karein.
export const CHAT_WINDOW_UNLIMITED = true;

async function assertWindowAnswers(db: SupabaseClient, userId: string, limit: number): Promise<void> {
  if (CHAT_WINDOW_UNLIMITED) return;
  const since = new Date(Date.now() - WINDOW_MS).toISOString();
  const rows = await db.select<{ created_at: string }>(
    "usage_logs",
    `user_id=eq.${userId}&feature=eq.chat&created_at=gt.${encodeURIComponent(since)}&select=created_at&order=created_at.desc&limit=${limit}`,
  );
  if (rows.length < limit) return;
  const oldest = Date.parse(rows[rows.length - 1]?.created_at ?? "");
  const retryAt = (Number.isNaN(oldest) ? Date.now() : oldest) + WINDOW_MS;
  throw new ApiError(
    "rate_limited",
    `मुफ़्त प्लान की 5 घंटे की सीमा पूरी हो गई है। लगभग ${istTime(retryAt)} बजे के बाद फिर कोशिश करें। बेसिक या प्रो में ये सीमा बड़ी है।`,
  );
}

// Subscription ka plan (active ya payment baaki). Free ho to null.
async function paidPlanOf(db: SupabaseClient, userId: string): Promise<string | null> {
  const subs = await db.select<{ plan: string }>(
    "subscriptions",
    `user_id=eq.${userId}&select=plan,status,current_period_end&order=updated_at.desc&limit=1`,
  );
  const row = subs[0] as { plan: string; status: string; current_period_end: string | null } | undefined;
  if (!row) return null;
  const live = row.status === "active" || row.status === "past_due" || (row.status === "trial" && row.current_period_end !== null && Date.parse(row.current_period_end) > Date.now());
  return live ? row.plan : null;
}

// Paid plan ki 5 ghante ki seema: mahine ke credits ka ek hissa, pichhle 5 ghante ke kharch se.
async function assertRollingWindow(db: SupabaseClient, userId: string, plan: string, needed: number): Promise<void> {
  const cap = capFor(await monthlyCreditsFor(db, plan));
  if (cap <= 0) return;

  const since = new Date(Date.now() - WINDOW_MS).toISOString();
  const rows = await db.select<{ amount: number; created_at: string }>(
    "credit_events",
    `user_id=eq.${userId}&kind=eq.spend&created_at=gt.${encodeURIComponent(since)}&select=amount,created_at`,
  );
  const verdict = windowVerdict(
    rows.map((r) => ({ at: Date.parse(r.created_at), amount: Math.abs(r.amount) })),
    Date.now(),
    needed,
    cap,
  );
  if (verdict.ok) return;

  throw new ApiError(
    "rate_limited",
    `आपकी 5 घंटे की सीमा पूरी हो गई है। लगभग ${istTime(verdict.retryAt)} बजे के बाद फिर कोशिश करें। आपके क्रेडिट बाकी हैं, और इस बीच कुछ नहीं कटा।`,
  );
}

// Samay bharat (IST) mein HH:MM, user ko dikhane ke liye.
function istTime(epochMs: number): string {
  return new Date(epochMs).toLocaleTimeString("hi-IN", {
    timeZone: "Asia/Kolkata",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
}

// Kaam successful hone par kharch. Same ref dobara aaye to kuch nahi katta.
// Return: true agar kharch hua (ya pehle hi ho chuka tha), false agar balance kam nikla.
export async function spendCredits(
  db: SupabaseClient,
  userId: string,
  amount: number,
  ref: string,
): Promise<boolean> {
  const result = await db.rpc<SpendRow[] | SpendRow>("spend_credits", {
    p_user: userId,
    p_amount: amount,
    p_ref: ref,
  });
  const row = Array.isArray(result) ? result[0] : result;
  return row?.ok === true;
}

// Ab tak kitna kharch hua (sab 'spend' events ka jod). Header mein dikhane ke liye.
// Amount spend par manfi hota hai, isliye absolute value jodte hain.
export async function getSpentTotal(db: SupabaseClient, userId: string): Promise<number> {
  const rows = await db.select<{ amount: number }>(
    "credit_events",
    `user_id=eq.${userId}&kind=eq.spend&select=amount`,
  );
  return rows.reduce((sum, r) => sum + Math.abs(r.amount), 0);
}

// Plan ke monthly credits, database (plans table) se. Row na ho to 0.
export async function monthlyCreditsFor(db: SupabaseClient, plan: string): Promise<number> {
  const rows = await db.select<{ monthly_credits: number }>(
    "plans",
    `plan=eq.${encodeURIComponent(plan)}&select=monthly_credits&limit=1`,
  );
  return rows[0]?.monthly_credits ?? 0;
}

// Booster kharidne par: credits balance mein jud jaate hain. Kabhi reset nahi hote.
// Ref = Razorpay payment id, isliye same payment dobara aaye to ek hi baar jorte hain.
export async function grantTopupCredits(
  db: SupabaseClient,
  userId: string,
  amount: number,
  ref: string,
): Promise<void> {
  await db.rpc<number>("grant_topup_credits", {
    p_user: userId,
    p_amount: amount,
    p_ref: ref,
  });
}

// Billing cycle shuru: plan ke credits. Purana plan balance reset hota hai (rollover nahi), booster nahi chhoota.
// Same ref dobara aaye to kuch nahi badalta, isliye Razorpay ke retry se double grant nahi hota.
export async function grantPlanCredits(
  db: SupabaseClient,
  userId: string,
  amount: number,
  ref: string,
): Promise<void> {
  await db.rpc<number>("grant_plan_credits", {
    p_user: userId,
    p_amount: amount,
    p_ref: ref,
  });
}