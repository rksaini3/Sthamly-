// Sthamly AI web: अंदर के प्लगइन. Sab hisaab seedha code mein hota hai (AI nahi), isliye tez aur sahi.
// Plugin on/off user ki pasand hai: localStorage mein (is device par).

export type PluginId = "gst" | "margin" | "reminder" | "notes";

export interface PluginInfo {
  id: PluginId;
  title: string;
  hint: string;
  // Ek chhota asli udaharan, taaki dikhe ki kya kaam aata hai.
  example: string;
}

export const PLUGINS: PluginInfo[] = [
  {
    id: "gst",
    title: "GST कैलकुलेटर",
    hint: "टैक्स जोड़ें या निकालें",
    example: "₹1000 के माल पर 18% GST जोड़ें तो कुल ₹1180; ₹1180 में से टैक्स निकालें तो ₹1000 और ₹90 + ₹90",
  },
  {
    id: "margin",
    title: "मार्जिन और छूट",
    hint: "मुनाफ़ा, मार्जिन और छूट के बाद दाम",
    example: "₹80 में लिया, ₹100 में बेचा: मुनाफ़ा ₹20, मार्जिन 20%; 10% छूट पर ₹90",
  },
  {
    id: "reminder",
    title: "रिमाइंडर",
    hint: "किसी समय पर याद दिलाएँ",
    example: "कल सुबह 9 बजे मंडी का आज का भाव चैट में आ जाएगा (लॉग-इन ज़रूरी)",
  },
  {
    id: "notes",
    title: "नोट्स",
    hint: "अपने नोट्स खोलें",
    example: "दुकान का हिसाब या ज़रूरी बातें लिखकर रखें, वो नोटबुक में मिलेंगी",
  },
];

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
