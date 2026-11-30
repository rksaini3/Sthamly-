// Sthamly AI web: kirana saman par GST. Source: CGST dar (22.09.2025 se lagu), Notification 09/2025-Central Tax (Rate), 17 sitambar 2025.
// Yahan 'rate' total GST hai (CGST ka doguna). 2026 ke badlaav is list mein nahi hain; naya gazette zaroor dekhein.

export interface GstItem {
  name: string;
  keys: string[];
  rate: number;
  note: string;
}

export const GST_SOURCE_NOTE =
  "स्रोत: CGST दर अधिसूचना 09/2025 (17 सितंबर 2025), 22.09.2025 से लागू। 2026 के बदलाव इसमें नहीं हैं; पक्की दर के लिए गजट देखें।";

export const GST_ITEMS: GstItem[] = [
  { name: "गेहूँ का आटा / मैदा", keys: ["आटा", "मैदा", "atta", "flour"], rate: 5, note: "पैक्ड और लेबल वाला। खुला हो तो 0%।" },
  { name: "चावल", keys: ["चावल", "rice"], rate: 5, note: "पैक्ड और लेबल वाला। खुला हो तो 0%।" },
  { name: "दालें (सूखी दलहन)", keys: ["दाल", "दालें", "pulses", "dal"], rate: 5, note: "पैक्ड और लेबल वाली। खुली हो तो 0%।" },
  { name: "चीनी", keys: ["चीनी", "sugar"], rate: 5, note: "पैक्ड सफ़ेद चीनी। खांडसारी और गुड़ का अलग नियम।" },
  { name: "नमक", keys: ["नमक", "salt"], rate: 0, note: "टेबल सॉल्ट, पैक्ड या खुला, 0%।" },
  { name: "चाय", keys: ["चाय", "tea"], rate: 5, note: "स्वादयुक्त चाय भी।" },
  { name: "कॉफ़ी (भुनी)", keys: ["कॉफ़ी", "कॉफी", "coffee"], rate: 5, note: "भुनी हुई कॉफ़ी।" },
  { name: "खाने का तेल", keys: ["तेल", "oil"], rate: 5, note: "सोयाबीन, मूँगफली, सूरजमुखी, पाम, सरसों आदि।" },
  { name: "मक्खन", keys: ["मक्खन", "butter"], rate: 5, note: "दूध से बना मक्खन।" },
  { name: "घी", keys: ["घी", "ghee"], rate: 5, note: "दूध से बना घी।" },
  { name: "पनीर", keys: ["पनीर", "paneer"], rate: 0, note: "पैक्ड या खुला, दोनों 0%।" },
  { name: "UHT दूध", keys: ["दूध", "milk", "uht"], rate: 0, note: "UHT, ताज़ा और पाश्चराइज़्ड दूध 0%।" },
  { name: "बिस्किट", keys: ["बिस्किट", "biscuit"], rate: 5, note: "बेकरी की चीज़ें, केक भी।" },
  { name: "नमकीन / भुजिया", keys: ["नमकीन", "भुजिया", "namkeen", "bhujia"], rate: 5, note: "खाने के लिए तैयार; पैक्ड या खुली, दोनों 5%।" },
  { name: "पैक्ड पानी", keys: ["पानी", "water"], rate: 5, note: "20 लीटर बोतल का अलग नियम इस सूची में नहीं मिला; जाँच लें।" },
  { name: "टूथपेस्ट", keys: ["टूथपेस्ट", "toothpaste"], rate: 5, note: "टूथपेस्ट।" },
  { name: "टॉयलेट साबुन (बार)", keys: ["साबुन", "soap"], rate: 5, note: "बार या टिक्की वाला टॉयलेट साबुन।" },
  { name: "लिक्विड या अन्य साबुन", keys: ["साबुन", "soap", "लिक्विड"], rate: 18, note: "बार के अलावा या लिक्विड साबुन।" },
  { name: "डिटर्जेंट / कपड़े धोने का पाउडर", keys: ["डिटर्जेंट", "detergent", "सर्फ", "पाउडर"], rate: 18, note: "कपड़े धोने का डिटर्जेंट या पाउडर।" },
];

// Naam ya keyword se khojta hai. Do akshar se kam ho to kuch nahi.
export function searchGst(query: string): GstItem[] {
  const q = query.trim().toLowerCase();
  if (q.length < 2) return [];
  return GST_ITEMS.filter((item) =>
    item.name.toLowerCase().includes(q) ||
    item.keys.some((k) => k.toLowerCase().includes(q) || q.includes(k.toLowerCase())),
  );
}
