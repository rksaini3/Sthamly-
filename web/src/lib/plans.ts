// Sthamly AI web: plan aur booster ki jaankari, ek hi jagah.
// Payment (Razorpay) abhi jud nahi hai, isliye PlansPage par kharidne ka button "जल्द" dikhta hai.
// Credits: chat 1, tasveer 30. Plan ke credits har mahine reset hote hain; booster ke kabhi expire nahi hote.
// Keemat final hai (Dec 2026). Worker ki topups.ts mein wahi numbers hone chahiye.

export interface TopupPack {
  id: string;
  title: string;
  note: string;
  priceInr: number;
  credits: number;
}

export type BillingCycle = "monthly" | "yearly";

export interface PaidPlan {
  id: "basic" | "pro" | "super";
  title: string;
  priceInr: number;
  priceYearlyInr: number;
  monthlyCredits: number;
  featured: boolean;
  benefits: readonly string[];
}

// Booster: ek hi pack, sabhi user ke liye. Credits kabhi expire nahi hote.
export const TOPUP_PACKS: readonly TopupPack[] = [
  { id: "booster", title: "बूस्टर पैक", note: "300 क्रेडिट (लगभग 10 तस्वीरें), काम ख़त्म होने पर", priceInr: 99, credits: 300 },
];

// Teen paid plan. Keemat aur credits final hain (Dec 2026). Database ka naam: basic = plus, pro = pro, super = super.
export const PAID_PLANS: readonly PaidPlan[] = [
  {
    id: "basic",
    title: "बेसिक",
    priceInr: 299,
    priceYearlyInr: 2990,
    monthlyCredits: 1000,
    featured: false,
    benefits: [
      "सिर्फ़ रोज़ ₹10 से कम",
      "हर महीने 1,000 क्रेडिट (लगभग 33 तस्वीरें)",
      "हर तस्वीर लगभग ₹10 से कम में",
      "सभी चैट मोड: दुकान, पढ़ाई, कानूनी, क्रिएटर",
      "हर महीने अपने-आप नवीनीकरण, कभी भी रद्द करें",
    ],
  },
  {
    id: "pro",
    title: "प्रो",
    priceInr: 499,
    priceYearlyInr: 4990,
    monthlyCredits: 3000,
    featured: true,
    benefits: [
      "रोज़ ₹17 से कम, सबसे लोकप्रिय",
      "हर महीने 3,000 क्रेडिट (लगभग 100 तस्वीरें)",
      "हर तस्वीर लगभग ₹5 से कम में",
      "सभी चैट मोड: दुकान, पढ़ाई, कानूनी, क्रिएटर",
      "हर महीने अपने-आप नवीनीकरण, कभी भी रद्द करें",
    ],
  },
  {
    id: "super",
    title: "सुपर",
    priceInr: 1499,
    priceYearlyInr: 14990,
    monthlyCredits: 12000,
    featured: false,
    benefits: [
      "रोज़ ₹50 से कम",
      "हर महीने 12,000 क्रेडिट (लगभग 400 तस्वीरें)",
      "हर तस्वीर लगभग ₹4 से कम में",
      "सभी चैट मोड: दुकान, पढ़ाई, कानूनी, क्रिएटर",
      "हर महीने अपने-आप नवीनीकरण, कभी भी रद्द करें",
    ],
  },
];

export const FREE_PLAN = {
  title: "फ़्री",
  priceInr: 0,
  benefits: [
    "रोज़ की सीमित चैट और बनाना",
    "बुनियादी सुविधाएँ",
  ],
};
