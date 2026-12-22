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
  // Rozana kharch ki line, cycle ke hisaab se.
  daily: { monthly: string; yearly: string };
  // Agent ki line: Basic par 2 agent ki seema hai, Pro/Super par nahi.
  agentLine: string;
  // Credits aur tasveer ki lagat. Renewal aur daily line cycle ke hisaab se alag hain.
  benefits: readonly string[];
}

// Renewal ki line: cycle ke hisaab se.
export const RENEW_HI: Record<BillingCycle, string> = {
  monthly: "हर महीने अपने-आप नवीनीकरण, कभी भी रद्द करें",
  yearly: "साल में एक बार नवीनीकरण, कभी भी रद्द करें",
};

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
    daily: { monthly: "सिर्फ़ रोज़ ₹10 से कम", yearly: "सिर्फ़ रोज़ ₹9 से कम (~₹8.19/दिन)" },
    agentLine: "अपने कस्टम एजेंट बनाएँ, शेयर करें और दूसरों के एजेंट से जुड़ें (2 एजेंट तक)",
    benefits: [
      "हर महीने 1,000 क्रेडिट (लगभग 33 तस्वीरें)",
      "हर तस्वीर लगभग ₹10 से कम में",
    ],
  },
  {
    id: "pro",
    title: "प्रो",
    priceInr: 499,
    priceYearlyInr: 4990,
    monthlyCredits: 3000,
    featured: true,
    daily: { monthly: "रोज़ ₹17 से कम, सबसे लोकप्रिय", yearly: "रोज़ ₹14 से कम (~₹13.67/दिन), सबसे लोकप्रिय" },
    agentLine: "अपने कस्टम एजेंट बनाएँ, शेयर करें और दूसरों के एजेंट से जुड़ें (असीमित)",
    benefits: [
      "हर महीने 3,000 क्रेडिट (लगभग 100 तस्वीरें)",
      "हर तस्वीर लगभग ₹5 से कम में",
    ],
  },
  {
    id: "super",
    title: "सुपर",
    priceInr: 1499,
    priceYearlyInr: 14990,
    monthlyCredits: 12000,
    featured: false,
    daily: { monthly: "रोज़ ₹50 से कम", yearly: "रोज़ ₹42 से कम (~₹41.07/दिन)" },
    agentLine: "अपने कस्टम एजेंट बनाएँ, शेयर करें और दूसरों के एजेंट से जुड़ें (असीमित)",
    benefits: [
      "हर महीने 12,000 क्रेडिट (लगभग 400 तस्वीरें)",
      "हर तस्वीर लगभग ₹4 से कम में",
    ],
  },
];

export const FREE_PLAN = {
  title: "फ़्री",
  priceInr: 0,
  benefits: [
    "रोज़ 30 मुफ़्त क्रेडिट",
    "रोज़ की सीमित चैट और बनाना",
    "बुनियादी सुविधाएँ",
  ],
};
