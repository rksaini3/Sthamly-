// Plans (प्लान और टॉपअप) screen ke shabd: Hindi aur English. Naya shabd jodein to dono jagah bharein.
// Server se aaye messages (kupon ka jawab, error) yahan nahi hain: woh server ki bhasha mein aate hain.

import type { SupportedLanguage } from "./languages";

type Copy = Record<SupportedLanguage, string>;

const S = {
  back: { hi: "← चैट पर वापस", en: "← Back to chat" },
  title: { hi: "प्लान और टॉपअप", en: "Plans and top-up" },
  intro: {
    hi: "हर महीने का प्लान, या ज़रूरत पड़ने पर बूस्टर। प्लान के क्रेडिट हर महीने रीसेट होते हैं, बूस्टर के कभी expire नहीं होते।",
    en: "A monthly plan, or a booster when you need it. Plan credits reset every month; booster credits never expire.",
  },
  promoTitle: { hi: "कूपन कोड लगाएं", en: "Apply a promo code" },
  promoNote: { hi: "Have a promo code? यहाँ लिखें।", en: "Have a promo code? Enter it here." },
  promoPlaceholder: { hi: "कोड लिखें", en: "Enter code" },
  promoAria: { hi: "प्रोमो कोड", en: "Promo code" },
  promoApply: { hi: "लगाएँ", en: "Apply" },
  giftTitle: { hi: "गिफ़्ट कोड लगाएं", en: "Apply a gift code" },
  giftNote: { hi: "गिफ़्ट कोड से credits आपके खाते में जुड़ जाते हैं।", en: "A gift code adds credits to your account." },
  giftPlaceholder: { hi: "गिफ़्ट कोड लिखें", en: "Enter gift code" },
  giftAria: { hi: "गिफ़्ट कोड", en: "Gift code" },
  giftApply: { hi: "लगाएँ", en: "Apply" },
  giftChecking: { hi: "जाँच हो रही है…", en: "Checking…" },
  giftFail: { hi: "गिफ़्ट कोड नहीं लग पाया। दोबारा कोशिश करें।", en: "The gift code could not be applied. Please try again." },
  promoChecking: { hi: "जाँच हो रही है…", en: "Checking…" },
  promoLoginCta: { hi: "लॉग-इन करके कूपन लगाएं", en: "Log in to apply a code" },
  couponFail: { hi: "कूपन नहीं लग पाया। दोबारा कोशिश करें।", en: "The code could not be applied. Please try again." },
  loginCta: { hi: "लॉग-इन करें", en: "Log in" },
  loginLead: { hi: "खरीदने के लिए", en: "To buy," },
  loginEnd: { hi: "।", en: "." },
  loading: { hi: "लोड हो रहा है…", en: "Loading…" },
  soon: { hi: "जल्द उपलब्ध", en: "Coming soon" },
  currentPlan: { hi: "आपका मौजूदा प्लान", en: "Your current plan" },
  changeSoon: { hi: "प्लान बदलना जल्द", en: "Plan change coming soon" },
  changeSoonInfo: {
    hi: "आपका सब्सक्रिप्शन चालू है। प्लान बदलने का विकल्प जल्द आएगा।",
    en: "Your subscription is active. Changing plans is coming soon.",
  },
  opening: { hi: "खुल रहा है…", en: "Opening…" },
  takePlan: { hi: "यह प्लान लें", en: "Choose this plan" },
  buy: { hi: "खरीदें", en: "Buy" },
  couponPlaceholder: { hi: "कूपन कोड (अगर हो)", en: "Coupon code (if any)" },
  couponAria: { hi: "कूपन कोड", en: "Coupon code" },
  balanceTitle: { hi: "आपका बैलेंस", en: "Your balance" },
  creditsLeft: { hi: " क्रेडिट बचे", en: " credits left" },
  planPart: { hi: "प्लान से", en: "From plan" },
  boosterPart: { hi: "बूस्टर से", en: "From booster" },
  neverExpire: { hi: "(कभी expire नहीं)", en: "(never expire)" },
  planLabel: { hi: "प्लान", en: "Plan" },
  cancelled: { hi: " · सब्सक्रिप्शन रद्द", en: " · Subscription cancelled" },
  pastDue: { hi: " · भुगतान बाकी है", en: " · Payment pending" },
  refreshing: { hi: "ताज़ा हो रहा है…", en: "Refreshing…" },
  refreshBalance: { hi: "बैलेंस ताज़ा करें", en: "Refresh balance" },
  unavailable: { hi: "बैलेंस और खरीदारी अभी उपलब्ध नहीं है।", en: "Balance and purchases are not available right now." },
  retry: { hi: "फिर से कोशिश करें", en: "Try again" },
  monthlyTitle: { hi: "मासिक प्लान", en: "Monthly plans" },
  monthlyIntro: { hi: "हर महीने अपने-आप नवीनीकरण। कभी भी रद्द करें।", en: "Renews automatically every month. Cancel anytime." },
  yearlyTitle: { hi: "सालाना प्लान", en: "Yearly plans" },
  yearlyIntro: { hi: "साल में एक बार नवीनीकरण (2 महीने मुफ़्त)।", en: "Renews once a year (2 months free)." },
  billingAria: { hi: "बिलिंग का तरीका", en: "Billing period" },
  monthly: { hi: "मासिक", en: "Monthly" },
  yearly: { hi: "सालाना (2 महीने फ्री)", en: "Yearly (2 months free)" },
  forever: { hi: "हमेशा", en: "forever" },
  freeCredits: { hi: "रोज़ की सीमा तक चैट और बनाना", en: "Chat and create up to the daily limit" },
  subActive: { hi: "सब्सक्रिप्शन चालू है", en: "Subscription active" },
  popular: { hi: "सबसे लोकप्रिय", en: "Most popular" },
  perYear: { hi: "/ साल", en: "/ year" },
  perMonth: { hi: "/ महीना", en: "/ month" },
  boosterTitle: { hi: "बूस्टर पैक (टॉपअप)", en: "Booster packs (top-up)" },
  boosterIntro: {
    hi: "प्लान के क्रेडिट खत्म हो जाएँ तो। बूस्टर के क्रेडिट कभी expire नहीं होते।",
    en: "For when your plan credits run out. Booster credits never expire.",
  },
  inviteCode: { hi: "आपका कोड:", en: "Your code:" },
  copied: { hi: "लिंक कॉपी हो गया", en: "Link copied" },
  copyLink: { hi: "लिंक कॉपी करें", en: "Copy link" },
  inviteLoading: { hi: "लिंक लोड हो रहा है…", en: "Loading link…" },
  rulesTitle: { hi: "क्रेडिट कैसे खर्च होते हैं", en: "How credits are used" },
  chatReply: { hi: "चैट का जवाब", en: "Chat reply" },
  perReply: { hi: "सामान्य बातचीत और सवाल-जवाब", en: "Everyday chat and questions" },
  oneCredit: { hi: "मुफ़्त", en: "Free" },
  liveSearch: { hi: "लाइव सर्च", en: "Live search" },
  liveSearchNote: { hi: "जब ताज़ा जानकारी चाहिए और परिणाम मिले", en: "When you need fresh information and a result is found" },
  liveSearchPrice: { hi: "+1 क्रेडिट", en: "+1 credit" },
  imageMake: { hi: "तस्वीर बनाना", en: "Image generation" },
  perImage: { hi: "हर तस्वीर पर", en: "Per image" },
  twentyFiveCredits: { hi: "25 क्रेडिट", en: "25 credits" },
  rulesNote: {
    hi: "सामान्य चैट मुफ़्त है। क्रेडिट सिर्फ़ लाइव सर्च और तस्वीर पर कटते हैं, और तभी जब परिणाम मिले। पहले प्लान के क्रेडिट लगते हैं, फिर बूस्टर के।",
    en: "Everyday chat is free. Credits are used only for live search and images, and only when a result is delivered. Plan credits are used first, then booster credits.",
  },
  needLogin: { hi: "पहले लॉग-इन करें।", en: "Please log in first." },
  paid: {
    hi: "भुगतान हो गया। क्रेडिट कुछ ही देर में जुड़ जाएँगे। नीचे 'बैलेंस ताज़ा करें' दबाएँ।",
    en: "Payment done. Credits will be added shortly. Press 'Refresh balance' below.",
  },
  genericError: { hi: "कुछ गड़बड़ हो गई। कृपया दोबारा कोशिश करें।", en: "Something went wrong. Please try again." },
} satisfies Record<string, Copy>;

export type PlansKey = keyof typeof S;

export interface PlansText {
  t: (key: PlansKey) => string;
  resetOn: (date: string) => string;
  creditsPerMonth: (n: string) => string;
  inviteBody: (reward: number) => string;
  planName: (db: string) => string;
}

const PLAN_NAME: Record<string, Copy> = {
  free: { hi: "फ़्री", en: "Free" },
  plus: { hi: "बेसिक", en: "Basic" },
  pro: { hi: "प्रो", en: "Pro" },
  super: { hi: "सुपर", en: "Super" },
};

export function plansText(lang: SupportedLanguage): PlansText {
  const hi = lang === "hi";
  return {
    t: (key) => S[key][lang],
    resetOn: (date) => (hi ? ` (${date} को रीसेट)` : ` (resets ${date})`),
    creditsPerMonth: (n) => (hi ? `${n} क्रेडिट / महीना` : `${n} credits / month`),
    inviteBody: (reward) =>
      hi
        ? `दोस्त आपके लिंक से जुड़े और अपना मोबाइल नंबर पक्का करे, तो आप दोनों को ${reward} बूस्टर क्रेडिट मिलेंगे। ये कभी expire नहीं होते।`
        : `When a friend joins through your link and verifies their mobile number, you both get ${reward} booster credits. They never expire.`,
    planName: (db) => (PLAN_NAME[db]?.[lang] ?? db),
  };
}

// Plan ke English naam, features (Hindi wale plans.ts mein hain).
export const RENEW_EN: Record<"monthly" | "yearly", string> = {
  monthly: "Renews automatically every month, cancel anytime",
  yearly: "Renews once a year, cancel anytime",
};

export const PLAN_COPY = {
  free: {
    title: "Free",
    benefits: ["30 free credits every day", "Limited daily chat and creation", "Basic features"],
  },
  basic: {
    title: "Basic",
    daily: { monthly: "Under ₹10 a day", yearly: "Under ₹9 a day (about ₹8.19/day)" },
    agentLine: "Create your own custom agents, share them, and join others' agents (up to 2 agents)",
    benefits: [
      "1,000 credits every month (about 33 images)",
      "Each image costs about ₹10 or less",
    ],
  },
  pro: {
    title: "Pro",
    daily: { monthly: "Under ₹17 a day, most popular", yearly: "Under ₹14 a day (about ₹13.67/day), most popular" },
    agentLine: "Create your own custom agents, share them, and join others' agents (unlimited)",
    benefits: [
      "3,000 credits every month (about 100 images)",
      "Each image costs about ₹5 or less",
    ],
  },
  super: {
    title: "Super",
    daily: { monthly: "Under ₹50 a day", yearly: "Under ₹42 a day (about ₹41.07/day)" },
    agentLine: "Create your own custom agents, share them, and join others' agents (unlimited)",
    benefits: [
      "12,000 credits every month (about 400 images)",
      "Each image costs about ₹4 or less",
    ],
  },
};

// Booster pack ka English (Hindi plans.ts mein hai).
export const BOOSTER_COPY = {
  title: "Booster pack",
  note: "300 credits (about 10 images), for when you need more",
};
