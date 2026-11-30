// Sthamly AI engine: client ke niyam. Chat ke jawab ke saath chips, disclaimer aur footer.
// Ye pure functions hain: koi network, koi AI credit nahi. Taaza khoj aur AI ka faisla worker karta hai.

export type ShortcutId = "udhaar" | "profit" | "gstrate";

export interface Shortcut {
  pluginId: ShortcutId;
  label: string;
}

const UDHAAR_RE = /उधार|बकाया|udhaar|udhar|baaki/i;
const PROFIT_RE = /मुनाफ़ा|मुनाफा|मार्जिन|profit|margin|munafa|munafaa/i;
const GST_RE = /\bgst\b|जीएसटी|जी\.एस\.टी/i;

// Track 4: user ke sawal mein 'udhaar' ya 'munafa' ho to seedha form ka chip.
// Sirf sujhav hai. Jawab ya kaam nahi rokta.
export function shortcutFor(userText: string): Shortcut | null {
  if (UDHAAR_RE.test(userText)) return { pluginId: "udhaar", label: "उधार का रिमाइंडर खोलें" };
  if (PROFIT_RE.test(userText)) return { pluginId: "profit", label: "प्रॉफ़िट कैलकुलेटर खोलें" };
  if (GST_RE.test(userText)) return { pluginId: "gstrate", label: "GST दर सूची खोलें" };
  return null;
}

export const LEGAL_DISCLAIMER = "यह सिर्फ़ जानकारी के लिए है, कानूनी सलाह नहीं। ज़रूरत हो तो वकील से मिलें।";

// Legal mode ke har jawab ke neeche disclaimer. Baaki modes mein kuch nahi.
export function legalNoteFor(mode: string): string | null {
  return mode === "legal" ? LEGAL_DISCLAIMER : null;
}

export const GST_NOTE =
  "संदर्भ: 22.09.2025 की जाँची हुई दरें। गैर-किराना सामान की दर बदल सकती है, खरीदने या बेचने से पहले पुष्टि कर लें।";

// GST ka sawal ho to jawab ke neeche sandarbh-note.
export function gstNoteFor(userText: string): string | null {
  return GST_RE.test(userText) ? GST_NOTE : null;
}

// Gahre ya jokhim wale sawal: jawab ke neeche ⋮ se "एक्सपर्ट से जुड़ें" ka sanket.
const EXPERT_RE = /कोर्ट|अदालत|नोटिस|\bITR\b|आईटीआर|GST रजिस्ट्रेशन|जीएसटी रजिस्ट्रेशन|सरकारी आवेदन/i;
export const EXPERT_HINT = "गहरे या जोखिम वाले सवाल के लिए जवाब के नीचे ⋮ मेनू से एक्सपर्ट से जुड़ सकते हैं।";

export function expertHintFor(userText: string): string | null {
  return EXPERT_RE.test(userText) ? EXPERT_HINT : null;
}
