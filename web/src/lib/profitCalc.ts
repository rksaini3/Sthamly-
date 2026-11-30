// Sthamly AI web: profit calculator ka hisaab. Koi AI nahi, koi hardcoded commission nahi.
// Commission aur shipping user khud bharta hai. Bikri ka daam GST sahit maana jaata hai.

export const PLATFORMS = ["Meesho", "Flipkart", "Amazon", "अन्य"] as const;
export type Platform = (typeof PLATFORMS)[number];

export const GST_CHOICES = [0, 5, 18] as const;
export type GstChoice = (typeof GST_CHOICES)[number];

export const GST_MODES = ["inclusive", "exclusive"] as const;
export type GstMode = (typeof GST_MODES)[number];

export interface ProfitInput {
  cost: number; // khareed ka daam (bina GST)
  sell: number; // bikri ka daam (inclusive: GST sahit; exclusive: GST se pehle)
  commissionPct: number; // platform commission, bikri ke daam ka %
  shipping: number; // shipping + packing (₹)
  gstPct: GstChoice;
  gstMode?: GstMode; // default inclusive
}

export interface ProfitResult {
  sellBeforeGst: number;
  gstAmount: number;
  customerPays: number;
  commission: number;
  netProfit: number;
  marginPct: number;
}

const round2 = (n: number) => Math.round(n * 100) / 100;

// Mundi ki tarah: sell GST sahit hai, to GST nikalkar aadhar daam milta hai.
// Profit = aadhar daam - khareed - commission - shipping. Margin = profit / bikri ka daam.
export function calcProfit(input: ProfitInput): ProfitResult {
  const exclusive = input.gstMode === "exclusive";
  // Inclusive: bikri ke daam mein GST pehle se hai, usse nikalte hain.
  // Exclusive: daam GST se pehle hai, GST grahak deta hai, aapka aadhar daam wahi rehta hai.
  const sellBeforeGst = exclusive ? input.sell : input.sell / (1 + input.gstPct / 100);
  const gstAmount = exclusive ? (input.sell * input.gstPct) / 100 : input.sell - sellBeforeGst;
  const customerPays = exclusive ? input.sell + gstAmount : input.sell;
  const commission = (input.sell * input.commissionPct) / 100;
  const netProfit = sellBeforeGst - input.cost - commission - input.shipping;
  const marginPct = input.sell === 0 ? 0 : (netProfit / input.sell) * 100;
  return {
    sellBeforeGst: round2(sellBeforeGst),
    gstAmount: round2(gstAmount),
    customerPays: round2(customerPays),
    commission: round2(commission),
    netProfit: round2(netProfit),
    marginPct: Math.round(marginPct * 10) / 10,
  };
}

export function profitNoteText(platform: Platform, input: ProfitInput, r: ProfitResult): string {
  return [
    `प्लेटफ़ॉर्म: ${platform}`,
    `खरीद: ₹${input.cost} | बिक्री (GST सहित): ₹${input.sell}`,
    `कमीशन: ${input.commissionPct}% (₹${r.commission}) | शिपिंग: ₹${input.shipping}`,
    input.gstMode === "exclusive"
      ? `GST: ${input.gstPct}% अलग से (ग्राहक से ₹${r.gstAmount}, कुल ₹${r.customerPays})`
      : `GST: ${input.gstPct}% शामिल (बिक्री से ₹${r.gstAmount} निकला)`,
    `शुद्ध मुनाफ़ा: ₹${r.netProfit} | मार्जिन: ${r.marginPct}%`,
  ].join("\n");
}
