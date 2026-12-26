// Sthamly AI web: अंदर के प्लगइन. Sab hisaab seedha code mein hota hai (AI nahi), isliye tez aur sahi.
// Plugin on/off user ki pasand hai: localStorage mein (is device par).

export type PluginId =
  | "gst"
  | "margin"
  | "reminder"
  | "notes"
  | "bill"
  | "change"
  | "units"
  | "pricechange"
  | "interest"
  | "commission"
  | "daybook"
  | "qtyprice"
  | "packs"
  | "original"
  | "market"
  | "gstrate"
  | "udhaar"
  | "profit"
  | "route"
  | "knapsack"
  | "schedule"
  | "forecast";

// Plugin catalog ke rol (inme se koi bhi). Ye chat ke role picker se alag hai.
export type PluginRole = "general" | "shop" | "seller" | "study" | "legal" | "creator" | "financial" | "govt" | "tutor" | "developer" | "research" | "writer";

export interface PluginInfo {
  id: PluginId;
  title: string;
  hint: string;
  // Ek chhota asli udaharan, taaki dikhe ki kya kaam aata hai.
  example: string;
  // Kin rolon mein yeh tool dikhta hai.
  roles: PluginRole[];
}

export const PLUGINS: PluginInfo[] = [
  {
    id: "gst",
    roles: ["shop", "seller"],
    title: "GST कैलकुलेटर",
    hint: "टैक्स जोड़ें या निकालें",
    example: "₹1000 के माल पर 18% GST जोड़ें तो कुल ₹1180; ₹1180 में से टैक्स निकालें तो ₹1000 और ₹90 + ₹90",
  },
  {
    id: "margin",
    roles: ["shop", "seller"],
    title: "मार्जिन और छूट",
    hint: "मुनाफ़ा, मार्जिन और छूट के बाद दाम",
    example: "₹80 में लिया, ₹100 में बेचा: मुनाफ़ा ₹20, मार्जिन 20%; 10% छूट पर ₹90",
  },
  {
    id: "reminder",
    roles: ["general", "seller", "shop", "study", "legal", "creator"],
    title: "रिमाइंडर",
    hint: "किसी समय पर याद दिलाएँ",
    example: "कल सुबह 9 बजे उधार वाले ग्राहक को याद दिलाने की लाइन चैट में आ जाएगी (लॉग-इन ज़रूरी)",
  },
  {
    id: "notes",
    roles: ["general", "seller", "shop", "study", "legal", "creator"],
    title: "नोट्स",
    hint: "अपने नोट्स खोलें",
    example: "दुकान का हिसाब या ज़रूरी बातें लिखकर रखें, वो नोटबुक में मिलेंगी",
  },
  {
    id: "bill",
    roles: ["shop"],
    title: "बिल जोड़ें",
    hint: "कई सामान का कुल बिल",
    example: "2 किलो ₹50 और 1 किलो ₹25.5: कुल बिल ₹125.5",
  },
  {
    id: "change",
    roles: ["shop"],
    title: "छुट्टे पैसे",
    hint: "कितने पैसे वापस करने हैं",
    example: "बिल ₹235, ग्राहक ने ₹500 दिए: ₹265 वापस करें",
  },
  {
    id: "units",
    roles: ["shop"],
    title: "इकाई बदलें",
    hint: "किलो-ग्राम, लीटर-मिली, दर्जन-नग",
    example: "1 किलो = 1000 ग्राम; 1 दर्जन = 12 नग",
  },
  {
    id: "pricechange",
    roles: ["shop", "seller"],
    title: "भाव में बदलाव",
    hint: "दाम कितना बढ़ा या घटा",
    example: "₹100 का दाम ₹120 हुआ: +₹20 (+20%)",
  },
  {
    id: "interest",
    roles: ["shop", "general"],
    title: "उधार का ब्याज",
    hint: "महीने के ब्याज से कुल रकम",
    example: "₹10,000 उधार, 2% महीना, 3 महीने: ब्याज ₹600, कुल ₹10,600",
  },
  {
    id: "commission",
    roles: ["seller", "shop"],
    title: "कमीशन / दलाली",
    hint: "कमीशन काटकर हाथ में कितना",
    example: "₹5000 की बिक्री पर 2% कमीशन: ₹100, हाथ में ₹4900",
  },
  {
    id: "daybook",
    roles: ["shop"],
    title: "दिन का हिसाब",
    hint: "आज की बिक्री में से खर्च घटाएँ",
    example: "बिक्री ₹8500, खर्च ₹1200: बचत ₹7300",
  },
  {
    id: "qtyprice",
    roles: ["shop"],
    title: "वज़न के हिसाब से दाम",
    hint: "किलो के भाव से ग्राम का दाम",
    example: "₹60 किलो का भाव, 250 ग्राम: ₹15",
  },
  {
    id: "packs",
    roles: ["shop", "general"],
    title: "कौन सा पैक सस्ता",
    hint: "दो पैक का प्रति किलो दाम",
    example: "1 किलो ₹80 बनाम 500 ग्राम ₹45 (₹90/किलो): 1 किलो सस्ता",
  },
  {
    id: "original",
    roles: ["shop", "seller"],
    title: "असली दाम",
    hint: "छूट के बाद के दाम से पुराना दाम",
    example: "₹450 में मिला, 10% छूट के बाद: असली दाम ₹500",
  },
  {
    id: "market",
    title: "आज का भाव (वेब से)",
    hint: "मंडी या बाज़ार का ताज़ा भाव, स्रोत और तारीख के साथ",
    example: "प्याज़ का भाव: जवाब के साथ वेब का लिंक और खोज की तारीख; स्रोत न मिले तो कोई भाव नहीं",
    roles: ["shop"],
  },
  {
    id: "gstrate",
    title: "किराना GST",
    hint: "किराना सामान पर कितना GST (सितंबर 2025 की सूची)",
    example: "घी पर 5%, नमक पर 0%, डिटर्जेंट पर 18%",
    roles: ["shop", "seller"],
  },
  {
    id: "udhaar",
    title: "उधार का रिमाइंडर",
    hint: "बकाया का संदेश बनाएँ, फिर WhatsApp पर भेजें",
    example: "रमेश का ₹500 कल तक: नरम, सामान्य या सख्त संदेश, एक टैप में WhatsApp पर",
    roles: ["shop"],
  },
  {
    id: "profit",
    title: "प्रॉफ़िट कैलकुलेटर",
    hint: "प्लेटफ़ॉर्म कमीशन, शिपिंग और GST के बाद असली मुनाफ़ा",
    example: "किसी ऑनलाइन प्लेटफ़ॉर्म पर ₹300 में बेचा, कमीशन और शिपिंग डालें, शुद्ध मुनाफ़ा और मार्जिन तुरंत",
    roles: ["seller", "shop"],
  },
  {
    id: "route",
    title: "डिलीवरी रूट",
    hint: "कई स्टॉप का सबसे छोटा रास्ता (सीधी रेखा की दूरी)",
    example: "4 पते डालें, सबसे छोटा क्रम और कुल दूरी; पहले वाले रास्ते से कितनी बचत हुई",
    roles: ["seller"],
  },
  {
    id: "knapsack",
    title: "बजट में बेस्ट स्टॉक",
    hint: "सीमित बजट में सबसे ज़्यादा फ़ायदे वाला माल चुनें",
    example: "₹5000 बजट, 4 आइटम (कीमत और फ़ायदा): कौन से लें कि फ़ायदा सबसे ज़्यादा हो",
    roles: ["seller"],
  },
  {
    id: "schedule",
    title: "काम और मशीन का शेड्यूल",
    hint: "कई काम, कई मशीनें: कुल समय सबसे कम करें",
    example: "2 काम, 2 मशीनें: हर काम के चरण मशीन:समय में लिखें; कुल समय और बचत",
    roles: ["seller"],
  },
  {
    id: "forecast",
    title: "अनुमान (पूर्वानुमान)",
    hint: "कोई भी आँकड़े (बिक्री, स्टॉक): आगे का अनुमान और स्टॉक कब खत्म होगा",
    example: "रोज़ की बिक्री के 8 आँकड़े डालें; अगले 3 दिन का अनुमान और कितनी गलती हो सकती है",
    roles: ["seller", "shop", "financial", "general"],
  },
];

// Mini tools abhi band hain (chat, Apps page, home panel). Wapas chalu karne ke liye sirf yeh true karein.
export const TOOLS_ENABLED = false;

export const PLUGINS_KEY = "sthamly_plugins_v1";

// Sab plugin default mein chalu. Galat ya gayab value par bhi sab chalu.
export function parseEnabled(raw: string | null): Record<PluginId, boolean> {
  const all = Object.fromEntries(PLUGINS.map((p) => [p.id, true])) as Record<PluginId, boolean>;
  if (raw === null) return all;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== "object" || parsed === null) return all;
    for (const p of PLUGINS) {
      const v = (parsed as Record<string, unknown>)[p.id];
      if (typeof v === "boolean") all[p.id] = v;
    }
    return all;
  } catch {
    return all;
  }
}

export function readEnabled(): Record<PluginId, boolean> {
  try {
    return parseEnabled(window.localStorage.getItem(PLUGINS_KEY));
  } catch {
    return parseEnabled(null);
  }
}

export function writeEnabled(value: Record<PluginId, boolean>): void {
  try {
    window.localStorage.setItem(PLUGINS_KEY, JSON.stringify(value));
  } catch {
    // Storage band ho to chup rahein: sirf is session mein badlav rahega.
  }
}

// ---- Hisaab ----

export interface GstResult {
  base: number;
  tax: number;
  total: number;
  cgst: number;
  sgst: number;
}

// mode "add": amount bina tax ka hai, tax jodna hai. mode "remove": amount tax ke saath hai, base nikalna hai.
// Rupaye ko do dashmalav tak rakhte hain.
export function calcGst(amount: number, ratePct: number, mode: "add" | "remove"): GstResult {
  const round = (n: number) => Math.round(n * 100) / 100;
  const rate = ratePct / 100;
  let base: number;
  let tax: number;
  if (mode === "add") {
    base = amount;
    tax = amount * rate;
  } else {
    base = amount / (1 + rate);
    tax = amount - base;
  }
  const total = base + tax;
  return {
    base: round(base),
    tax: round(tax),
    total: round(total),
    cgst: round(tax / 2),
    sgst: round(tax / 2),
  };
}

export interface MarginResult {
  profit: number;
  marginPct: number;
}

// Mundi (margin) = (bechne ka daam - kharcha) / bechne ka daam.
export function calcMargin(cost: number, sell: number): MarginResult {
  const profit = sell - cost;
  const marginPct = sell === 0 ? 0 : (profit / sell) * 100;
  return { profit: Math.round(profit * 100) / 100, marginPct: Math.round(marginPct * 10) / 10 };
}

// Chhoot ke baad daam aur kitni bachat.
export function calcDiscount(price: number, discountPct: number): { final: number; saved: number } {
  const saved = price * (discountPct / 100);
  return { final: Math.round((price - saved) * 100) / 100, saved: Math.round(saved * 100) / 100 };
}

export interface BillItem {
  qty: number;
  price: number;
}

// Sab saamaan ka kul. Jis line mein mātra ya daam 0 ho, woh ginti mein nahi.
export function calcBill(items: BillItem[]): { total: number; lines: number } {
  const valid = items.filter((i) => i.qty > 0 && i.price > 0);
  const total = valid.reduce((sum, i) => sum + i.qty * i.price, 0);
  return { total: Math.round(total * 100) / 100, lines: valid.length };
}

// Bill se zyada diya to wapas, kam diya to aur chahiye.
export function calcChange(total: number, paid: number): { change: number; short: number } {
  const diff = Math.round((paid - total) * 100) / 100;
  return { change: diff > 0 ? diff : 0, short: diff < 0 ? -diff : 0 };
}

export type UnitKey = "kg" | "g" | "l" | "ml" | "dozen" | "piece";

export const UNIT_KEYS: UnitKey[] = ["kg", "g", "l", "ml", "dozen", "piece"];

export const UNIT_LABEL: Record<UnitKey, string> = {
  kg: "किलो",
  g: "ग्राम",
  l: "लीटर",
  ml: "मिली",
  dozen: "दर्जन",
  piece: "नग",
};

// Har unit ka group aur base (g, ml, nag) se factor. Sirf same group ki unit badlti hain.
const UNIT_INFO: Record<UnitKey, { group: "weight" | "volume" | "count"; factor: number }> = {
  kg: { group: "weight", factor: 1000 },
  g: { group: "weight", factor: 1 },
  l: { group: "volume", factor: 1000 },
  ml: { group: "volume", factor: 1 },
  dozen: { group: "count", factor: 12 },
  piece: { group: "count", factor: 1 },
};

export function convertUnit(value: number, from: UnitKey, to: UnitKey): number | null {
  const a = UNIT_INFO[from];
  const b = UNIT_INFO[to];
  if (a.group !== b.group) return null;
  return Math.round((value * a.factor * 10000) / b.factor) / 10000;
}

// Purana daam se naya daam tak: kitna fark aur kitne % badla.
export function calcPriceChange(oldPrice: number, newPrice: number): { diff: number; pct: number } {
  const diff = Math.round((newPrice - oldPrice) * 100) / 100;
  const pct = oldPrice === 0 ? 0 : Math.round(((newPrice - oldPrice) / oldPrice) * 1000) / 10;
  return { diff, pct };
}

// Udhaar ka saada (simple) byaaj: mahine ke hisaab se.
export function calcInterest(
  principal: number,
  monthlyPct: number,
  months: number,
): { interest: number; total: number } {
  const interest = Math.round(principal * (monthlyPct / 100) * months * 100) / 100;
  return { interest, total: Math.round((principal + interest) * 100) / 100 };
}

// Kamishan: bikri par kitna kata aur haath mein kitna bacha.
export function calcCommission(amount: number, pct: number): { commission: number; net: number } {
  const commission = Math.round(amount * (pct / 100) * 100) / 100;
  return { commission, net: Math.round((amount - commission) * 100) / 100 };
}

// Din ka hisaab: bikri mein se kharcha ghatao. Minus ho to ghaata.
export function calcDayBook(sales: number, expenses: number): { net: number } {
  return { net: Math.round((sales - expenses) * 100) / 100 };
}

// Kilo ke bhaav se gram ka daam.
export function calcQtyPrice(pricePerKg: number, grams: number): number {
  return Math.round(pricePerKg * (grams / 1000) * 100) / 100;
}

// Do pack ka prati kilo daam. Jo kam ho, woh sasta.
export function comparePacks(
  a: { grams: number; price: number },
  b: { grams: number; price: number },
): { perKgA: number; perKgB: number; cheaper: "a" | "b" | "same" } | null {
  if (a.grams <= 0 || b.grams <= 0 || a.price <= 0 || b.price <= 0) return null;
  const perKgA = Math.round((a.price / a.grams) * 1000 * 100) / 100;
  const perKgB = Math.round((b.price / b.grams) * 1000 * 100) / 100;
  const cheaper = perKgA === perKgB ? "same" : perKgA < perKgB ? "a" : "b";
  return { perKgA, perKgB, cheaper };
}

// Chhoot ke baad ka daam se asli (chhoot se pehle) daam.
export function calcOriginalPrice(finalPrice: number, pct: number): number | null {
  if (pct < 0 || pct >= 100) return null;
  return Math.round((finalPrice / (1 - pct / 100)) * 100) / 100;
}

// Rol chune to sirf uske tool. "all" par sab.
export function pluginsForRole(role: PluginRole | "all"): PluginInfo[] {
  return role === "all" ? PLUGINS : PLUGINS.filter((p) => p.roles.includes(role));
}
