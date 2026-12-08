// Sthamly AI web: tool pages ka SEO meta (path, title, description). Ye chhoti list entry bundle mein rehti hai;
// poora content toolPages.ts mein hai. Sync check: src/lib/seo.test.ts.

export interface ToolMeta {
  path: string;
  title: string;
  description: string;
}

export const TOOL_META: readonly ToolMeta[] = [
  { path: "/tools/meesho-listing-hindi", title: "Meesho लिस्टिंग हिंदी में मुफ़्त बनाएँ · Sthamly", description: "Meesho प्रोडक्ट का टाइटल, डिस्क्रिप्शन और कीवर्ड हिंदी या हिंग्लिश में कैसे लिखें। Sthamly पर मुफ़्त में आज़माएँ।" },
  { path: "/tools/shop-name-hindi", title: "दुकान का नाम कैसे रखें, हिंदी में आइडिया · Sthamly", description: "छोटी दुकान के लिए याद रहने वाला नाम कैसे चुनें। हिंदी और हिंग्लिश में नाम के आइडिया लें, Sthamly पर मुफ़्त में।" },
  { path: "/tools/whatsapp-offer-poster", title: "WhatsApp के लिए ऑफर पोस्टर कैसे बनाएँ · Sthamly", description: "दुकान के ऑफर का पोस्टर और WhatsApp मैसेज हिंदी में बनाएँ। सामान, कीमत और तारीख लिखें, Sthamly पर मुफ़्त आज़माएँ।" },
  { path: "/tools/instagram-caption-hindi", title: "Instagram कैप्शन हिंदी में लिखें · Sthamly", description: "दुकान या प्रोडक्ट के लिए Instagram कैप्शन और हैशटैग हिंदी और हिंग्लिश में लिखें। Sthamly पर मुफ़्त में आज़माएँ।" },
  { path: "/tools/shop-ad-hindi", title: "दुकान का विज्ञापन हिंदी में लिखें · Sthamly", description: "छोटी दुकान का विज्ञापन, बोर्ड और पैम्फ़लेट का टेक्स्ट हिंदी में लिखें। दुकान की जानकारी दें और Sthamly पर मुफ़्त आज़माएँ।" },
  { path: "/meesho-title-generator", title: "Meesho टाइटल जनरेटर हिंदी में · Sthamly", description: "Meesho प्रोडक्ट के लिए अच्छा टाइटल हिंदी और हिंग्लिश में कैसे बनाएं। सही कीवर्ड, साइज़ और रंग के साथ। Sthamly पर मुफ़्त आज़माएँ।" },
  { path: "/product-photo-white-background", title: "प्रोडक्ट फ़ोटो का सफ़ेद बैकग्राउंड बनाएँ · Sthamly", description: "प्रोडक्ट की फ़ोटो का सफ़ेद बैकग्राउंड कैसे बनाएं। फ़ोटो लेने का सही तरीका और Sthamly से बैकग्राउंड साफ़ करने के आसान स्टेप।" },
  { path: "/dukan-offer-poster-maker", title: "दुकान के लिए ऑफ़र पोस्टर बनाएँ · Sthamly", description: "दुकान का ऑफ़र पोस्टर हिंदी में कैसे बनाएं। सामान, कीमत और तारीख साफ़ लिखने के तरीके। Sthamly पर मुफ़्त में आज़माएँ।" },
  { path: "/whatsapp-payment-reminder", title: "WhatsApp पेमेंट रिमाइंडर विनम्र भाषा में · Sthamly", description: "ग्राहक को WhatsApp पर पेमेंट रिमाइंडर विनम्र हिंदी या हिंग्लिश में कैसे भेजें। सही समय, सही शब्द और सावधानियाँ। Sthamly पर मुफ़्त।" },
  { path: "/tools/quantum-lab-classical-vs-quantum", title: "क्वांटम लैब: क्लासिकल बनाम क्वांटम-इंस्पायर्ड, ईमानदार नतीजे · Sthamly", description: "QUBO, SQA और क्लासिकल solver (CP-SAT, SA) की असली तुलना। क्वांटम-इंस्पायर्ड तरीका अभी क्लासिकल से बेहतर साबित नहीं हुआ, यही नतीजे यहाँ हैं।" },
];

// English tool pages ka meta (/en/tools/...). Sync check: src/lib/seo.test.ts (toolPagesEn.ts se milta hai).
export const TOOL_META_EN: readonly ToolMeta[] = [
  { path: "/en/tools/meesho-listing", title: "Meesho listing in English, free · Sthamly", description: "How to write a Meesho product title, description and keywords in English or Hinglish. Simple steps, examples and mistakes to avoid. Try Sthamly free." },
  { path: "/en/tools/shop-name-ideas", title: "Shop name ideas in English and Hindi · Sthamly", description: "How to pick a short, memorable name for your small shop. Get name ideas in English, Hindi or Hinglish with Sthamly, and check them before you use one." },
  { path: "/en/tools/whatsapp-offer-poster", title: "WhatsApp offer message and poster for shops · Sthamly", description: "Write a WhatsApp offer message in English or Hinglish. Put the product, price and date first, then share it with customers. Free on Sthamly." },
  { path: "/en/tools/instagram-caption", title: "Instagram captions in English and Hindi · Sthamly", description: "Write Instagram captions and hashtags for your shop or product in English, Hindi or Hinglish. Simple steps and examples. Try Sthamly free." },
  { path: "/en/tools/shop-ad", title: "Shop advertisement text in English · Sthamly", description: "Write short ad text for a shop board, pamphlet or local notice in English or Hinglish. Share your shop details and get simple text." },
  { path: "/en/tools/meesho-title-generator", title: "Meesho title generator in English · Sthamly", description: "Create a clear Meesho product title in English or Hinglish with the right keywords, size and colour. Simple steps and examples. Try Sthamly free." },
  { path: "/en/tools/product-photo-white-background", title: "White background for product photos · Sthamly", description: "How to give your product photo a clean white background. Tips for taking the photo, and how to clean the background with Sthamly, step by step." },
  { path: "/en/tools/shop-offer-poster", title: "Shop offer poster maker in English · Sthamly", description: "How to make a shop offer poster in English or Hinglish. Write the product, price and date clearly, with simple colour tips. Try Sthamly free." },
  { path: "/en/tools/whatsapp-payment-reminder", title: "WhatsApp payment reminder, polite message · Sthamly", description: "How to send a polite WhatsApp payment reminder to a customer in English or Hinglish. Right timing, right words and what to avoid. Free on Sthamly." },
  { path: "/en/tools/quantum-lab-classical-vs-quantum", title: "Quantum Lab: classical vs quantum-inspired, honest results · Sthamly", description: "QUBO, SQA and classical solvers (CP-SAT, SA) compared honestly. Our tests show the quantum-inspired method has not beaten classical solvers yet." },
];

// Hindi page <-> English page ke jode. hreflang (alternate links) aur sitemap ke liye.
// Ye list seo.ts mein use hoti hai, isliye bundle mein halki rehti hai.
export const TOOL_PAIRS: ReadonlyArray<{ hi: string; en: string }> = [
  { hi: "/tools/meesho-listing-hindi", en: "/en/tools/meesho-listing" },
  { hi: "/tools/shop-name-hindi", en: "/en/tools/shop-name-ideas" },
  { hi: "/tools/whatsapp-offer-poster", en: "/en/tools/whatsapp-offer-poster" },
  { hi: "/tools/quantum-lab-classical-vs-quantum", en: "/en/tools/quantum-lab-classical-vs-quantum" },
  { hi: "/tools/instagram-caption-hindi", en: "/en/tools/instagram-caption" },
  { hi: "/tools/shop-ad-hindi", en: "/en/tools/shop-ad" },
  { hi: "/meesho-title-generator", en: "/en/tools/meesho-title-generator" },
  { hi: "/product-photo-white-background", en: "/en/tools/product-photo-white-background" },
  { hi: "/dukan-offer-poster-maker", en: "/en/tools/shop-offer-poster" },
  { hi: "/whatsapp-payment-reminder", en: "/en/tools/whatsapp-payment-reminder" },
];
