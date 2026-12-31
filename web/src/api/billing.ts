// Sthamly AI web: billing ka API aur Razorpay Checkout (subscription aur booster).
// Worker order ya subscription banata hai, Razorpay ka popup yahin khulta hai.
// Payment ho jaane ka matlab client par credits nahi: credits sirf webhook (Worker) jorta hai.
// Client sirf balance dobara padhta hai. Card ya UPI ki detail web ko kabhi nahi dikhti; Razorpay ka apna popup sambhalta hai.

import { requestJson } from "./client";

const RAZORPAY_SCRIPT_URL = "https://checkout.razorpay.com/v1/checkout.js";

export type PaidTierId = "basic" | "pro" | "super";
export type TopupPackId = "booster" | "apiwallet";

export interface BillingStatus {
  plan: string;
  subscription_status: "none" | "active" | "past_due" | "cancelled";
  current_period_end: string | null;
  credits: { plan: number; topup: number; total: number; used: number };
  chat_window?: { used: number; limit: number; reset_at: string | null };
  quick_try_available: boolean;
}

interface SubscriptionOrder {
  subscription_id: string;
  key_id: string;
  tier: PaidTierId;
  short_url: string | null;
}

interface TopupOrder {
  order_id: string;
  key_id: string;
  amount: number;
  currency: string;
  pack: TopupPackId;
}

// Razorpay popup ka 'paid' sirf itna batata hai ki user ne payment poori ki. Credits webhook ke baad aate hain.
export type CheckoutResult = "paid" | "dismissed";

const PAYMENT_FAILED_MESSAGE = "भुगतान नहीं हो पाया। दोबारा कोशिश करें।";
const SCRIPT_FAILED_MESSAGE = "भुगतान की स्क्रीन नहीं खुल पाई। इंटरनेट जांचें और दोबारा कोशिश करें।";

export const TIER_LABEL: Record<PaidTierId, string> = {
  basic: "बेसिक प्लान",
  pro: "प्रो प्लान",
  super: "सुपर प्लान",
};

export const PACK_LABEL: Record<TopupPackId, string> = {
  booster: "बूस्टर पैक",
  apiwallet: "API वॉलेट (₹100)",
};

export function fetchBillingStatus(token: string): Promise<BillingStatus> {
  return requestJson<BillingStatus>("/api/billing/status", { token, method: "GET" });
}

function createSubscription(
  token: string,
  tier: PaidTierId,
  cycle: "monthly" | "yearly",
): Promise<SubscriptionOrder> {
  return requestJson<SubscriptionOrder>("/api/billing/checkout", {
    token,
    method: "POST",
    body: { tier, cycle },
  });
}

function createTopupOrder(token: string, pack: TopupPackId, coupon?: string): Promise<TopupOrder> {
  const code = coupon?.trim() ?? "";
  return requestJson<TopupOrder>("/api/billing/topup", {
    token,
    method: "POST",
    body: code.length > 0 ? { pack, coupon: code } : { pack },
  });
}

// Razorpay Checkout script ek hi baar load hoti hai, aur ek hi promise saajha rehta hai.
type RazorpayInstance = {
  open: () => void;
  on: (event: "payment.failed", handler: () => void) => void;
};
type RazorpayCtor = new (options: Record<string, unknown>) => RazorpayInstance;

let scriptPromise: Promise<void> | null = null;

function currentRazorpay(): RazorpayCtor | undefined {
  return (window as unknown as { Razorpay?: RazorpayCtor }).Razorpay;
}

function loadRazorpay(): Promise<RazorpayCtor> {
  const ready = currentRazorpay();
  if (ready) return Promise.resolve(ready);

  if (scriptPromise === null) {
    scriptPromise = new Promise<void>((resolve, reject) => {
      const script = document.createElement("script");
      script.src = RAZORPAY_SCRIPT_URL;
      script.async = true;
      script.onload = () => resolve();
      script.onerror = () => {
        script.remove();
        scriptPromise = null;
        reject(new Error(SCRIPT_FAILED_MESSAGE));
      };
      document.head.appendChild(script);
    });
  }

  return scriptPromise.then(() => {
    const ctor = currentRazorpay();
    if (!ctor) throw new Error(SCRIPT_FAILED_MESSAGE);
    return ctor;
  });
}

// Razorpay ka popup. 'paid' aur 'dismissed' dono normal jawab hain; payment fail par error.
export function openCheckout(options: Record<string, unknown>): Promise<CheckoutResult> {
  return loadRazorpay().then(
    (Ctor) =>
      new Promise<CheckoutResult>((resolve, reject) => {
        const instance = new Ctor({
          ...options,
          name: "Sthamly",
          handler: () => resolve("paid"),
          modal: { ondismiss: () => resolve("dismissed") },
        });
        instance.on("payment.failed", () => reject(new Error(PAYMENT_FAILED_MESSAGE)));
        instance.open();
      }),
  );
}

// Paid plan kharidna: pehle Worker se subscription, phir Razorpay popup.
export async function buySubscription(
  token: string,
  tier: PaidTierId,
  cycle: "monthly" | "yearly" = "monthly",
): Promise<CheckoutResult> {
  const order = await createSubscription(token, tier, cycle);
  try {
    return await openCheckout({
      key: order.key_id,
      subscription_id: order.subscription_id,
      description: `${TIER_LABEL[tier]} (${cycle === "yearly" ? "सालाना" : "मासिक"})`,
    });
  } catch (err) {
    // Razorpay ki script (popup) nahi khuli: hosted payment page par bhejte hain.
    const scriptFailed = err instanceof Error && err.message === SCRIPT_FAILED_MESSAGE;
    if (scriptFailed && order.short_url) {
      window.location.assign(order.short_url);
      return "dismissed";
    }
    throw err;
  }
}

// Booster kharidna: pehle Worker se order (amount server tay karta hai), phir Razorpay popup.
export async function buyTopup(token: string, pack: TopupPackId, coupon?: string): Promise<CheckoutResult> {
  const order = await createTopupOrder(token, pack, coupon);
  return openCheckout({
    key: order.key_id,
    order_id: order.order_id,
    amount: order.amount,
    currency: order.currency,
    description: PACK_LABEL[pack],
  });
}
// Founder kupon (FOUNDER100): Basic trial. Server hi check karta hai (ginti, ek user ek baar).
export type PromoStatus = "ok" | "invalid" | "exhausted" | "already" | "has_plan";

export interface PromoResponse {
  status: PromoStatus;
  message: string;
}

export function redeemPromo(token: string, code: string): Promise<PromoResponse> {
  return requestJson<PromoResponse>("/api/billing/promo", {
    token,
    method: "POST",
    body: { code: code.trim() },
  });
}

// Naye saal ka gift code: credits balance mein jud jaate hain. Server hi cap, expiry aur ek-baar check karta hai.
export type GiftStatus = "ok" | "invalid" | "expired" | "exhausted" | "already";

export interface GiftResponse {
  status: GiftStatus;
  credits: number;
  message: string;
}

export function redeemGift(token: string, code: string): Promise<GiftResponse> {
  return requestJson<GiftResponse>("/api/billing/gift/redeem", {
    token,
    method: "POST",
    body: { code: code.trim() },
  });
}

// Invite & Earn: user ka code aur share link.
export interface ReferralInfo {
  code: string;
  reward_credits: number;
  link: string;
}

export function getReferral(token: string): Promise<ReferralInfo> {
  return requestJson<ReferralInfo>("/api/billing/referral", { token, method: "GET" });
}

export interface ReferralClaimResponse {
  status: "ok" | "invalid" | "self" | "already";
  reward_credits: number;
}

export function claimReferral(token: string, code: string): Promise<ReferralClaimResponse> {
  return requestJson<ReferralClaimResponse>("/api/billing/referral/claim", {
    token,
    method: "POST",
    body: { code: code.trim() },
  });
}

// Login par ?ref=CODE aaya to yahin rakhte hain, phone pakka hone par claim hota hai.
const REF_STORAGE_KEY = "sthamly.refCode";

export function saveRefCode(code: string): void {
  try {
    localStorage.setItem(REF_STORAGE_KEY, code.trim().toUpperCase());
  } catch {
    // Storage na mile to referral ka inaam nahi, login phir bhi chalta hai.
  }
}

export function readRefCode(): string | null {
  try {
    return localStorage.getItem(REF_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function clearRefCode(): void {
  try {
    localStorage.removeItem(REF_STORAGE_KEY);
  } catch {
    // Kuch nahi karna.
  }
}
