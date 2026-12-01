// Sthamly AI Worker: booster (top-up) pack. Keemat aur credits yahin tay hote hain.
// Web ki lib/plans.ts mein wahi numbers hone chahiye. Webhook amount milaata hai, taaki galat amount par credits na jaayen.
// Ek hi pack: ₹99 = 300 credits. Free aur paid, dono user kharid sakte hain.

export const TOPUP_IDS = ["booster"] as const;
export type TopupId = (typeof TOPUP_IDS)[number];

export interface TopupPack {
  id: TopupId;
  amountInr: number;
  credits: number;
}

export const TOPUP_PACKS: Record<TopupId, TopupPack> = {
  booster: { id: "booster", amountInr: 99, credits: 300 },
};

export function isTopupId(value: unknown): value is TopupId {
  return typeof value === "string" && (TOPUP_IDS as readonly string[]).includes(value);
}
