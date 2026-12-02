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
];
