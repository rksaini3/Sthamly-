// Sthamly AI Worker: 5 ghante ki rolling seema (paid plan). Pure ganit, DB ke bina.
// Seema = mahine ke credits ka ek hissa (CAP_SHARE). Pichhle 5 ghante ke kharch se tay hoti hai.
// Rukne par wapas kab khulega, ye bhi yahin nikalta hai: sabse purana kharch jab 5 ghante purana ho jaaye.

export const WINDOW_MS = 5 * 60 * 60 * 1000;
// Mahine ke credits ka kitna hissa ek 5 ghante ki window mein ja sakta hai.
export const CAP_SHARE = 0.15;
// Free plan: 5 ghante mein kitne jawab (credits ke bina).
export const FREE_ANSWERS_PER_WINDOW = 20;

export interface SpendRow {
  // Kharch ka samay (epoch ms).
  at: number;
  // Positive credits (kharch ki rakam).
  amount: number;
}

export type WindowVerdict = { ok: true } | { ok: false; retryAt: number; cap: number };

export function capFor(monthlyCredits: number): number {
  return Math.floor(monthlyCredits * CAP_SHARE);
}

// Kya 'needed' credits is window mein lag sakte hain? Nahi to kab tak kuch khali hoga.
export function windowVerdict(
  rows: readonly SpendRow[],
  now: number,
  needed: number,
  cap: number,
): WindowVerdict {
  if (cap <= 0) return { ok: true };
  const live = rows
    .filter((r) => r.at > now - WINDOW_MS)
    .sort((a, b) => a.at - b.at);
  const spent = live.reduce((sum, r) => sum + r.amount, 0);
  if (spent + needed <= cap) return { ok: true };

  // Purane kharch ek-ek karke khatam hon: kitni rakam khali ho, to kis samay?
  let freed = 0;
  const target = spent + needed - cap;
  for (const r of live) {
    freed += r.amount;
    if (freed >= target) {
      return { ok: false, retryAt: r.at + WINDOW_MS, cap };
    }
  }
  // Needed hi cap se bada hai: window se kuch bhi khali karke nahi milega.
  return { ok: false, retryAt: now + WINDOW_MS, cap };
}
