// Sthamly AI Worker: booster ke liye kupon. Chhoot ki ganit yahin, ek hi jagah.
// Order banate samay aur webhook (paise milne par) dono yahi function chalate hain, taaki amount kabhi na badle.
// Kupon ki list yahin hai: naya kupon jodne ke liye COUPONS mein entry daalein (PR se, review ke baad).
// Ginti (kitni baar use hua) KV mein rakhi jaati hai. Ek user ek kupon ek hi baar.

export interface Coupon {
  // Hamesha bade letters mein. Customer chhote letters bhi likhe to chalega.
  code: string;
  // Ya percentOff ya amountOffInr, dono nahi. Percent 1 se 90 ke beech.
  percentOff?: number;
  amountOffInr?: number;
  // ISO time. Iske baad naya order nahi banega (paid order par asar nahi).
  expiresAt: string;
  // Kul kitni baar use ho sakta hai (sabhi users ko milakar).
  maxRedemptions: number;
}

// Abhi koi kupon chalu nahi. Kupon yahan jodein.
export const COUPONS: readonly Coupon[] = [];

// Chhoot ke baad kam se kam itni rakam bachti hai (paise). Razorpay ki kam se kam rakam se upar.
const MIN_PAYABLE_PAISE = 100;

export function normalizeCode(raw: string): string {
  return raw.trim().toUpperCase();
}

export function findCoupon(code: string, list: readonly Coupon[] = COUPONS): Coupon | null {
  const wanted = normalizeCode(code);
  return list.find((c) => c.code === wanted) ?? null;
}

// Kupon ki chhoot ke baad final amount (paise). Galat kupon ho to asli amount hi.
export function discountedPaise(basePaise: number, coupon: Coupon | null): number {
  if (coupon === null) return basePaise;
  let off = 0;
  if (typeof coupon.percentOff === "number") {
    off = Math.floor((basePaise * coupon.percentOff) / 100);
  } else if (typeof coupon.amountOffInr === "number") {
    off = coupon.amountOffInr * 100;
  }
  const payable = basePaise - off;
  return Math.max(MIN_PAYABLE_PAISE, Math.min(basePaise, payable));
}

// Naya order banane se pehle: kupon chalu hai, samay mein hai, aur ginti baaki hai?
// usesSoFar aur userAlreadyUsed KV se aate hain (caller padhta hai).
export function checkCouponUsable(
  coupon: Coupon,
  now: Date,
  usesSoFar: number,
  userAlreadyUsed: boolean,
): boolean {
  if (Date.parse(coupon.expiresAt) <= now.getTime()) return false;
  if (usesSoFar >= coupon.maxRedemptions) return false;
  if (userAlreadyUsed) return false;
  return true;
}
