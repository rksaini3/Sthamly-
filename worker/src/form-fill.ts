// Sthamly AI Worker: पर्ची/बिल की फ़ोटो से फ़ॉर्म भरने ka pure hissa (AI jawab ki safai).
// AI ka jawab bharosemand nahi maana jaata: har khaana alag se check hota hai. Galat ya ajeeb value chhod di jaati hai.
// Ye file bina network ke test ho sakti hai.

export const FORM_IDS = ["udhar_reminder", "profit_calculator"] as const;
export type FormId = (typeof FORM_IDS)[number];

export const PLATFORMS = ["Meesho", "Flipkart", "Amazon", "अन्य"] as const;

const MAX_MONEY = 10_000_000;
const MAX_NAME_CHARS = 60;

export function isFormId(value: unknown): value is FormId {
  return typeof value === "string" && (FORM_IDS as readonly string[]).includes(value);
}

export function buildFormPrompt(form: FormId): string {
  if (form === "udhar_reminder") {
    return [
      "यह फ़ोटो किसी उधार की पर्ची या बही की है। इसमें से ये जानकारी पढ़ो।",
      'सिर्फ़ JSON लौटाओ, कोई और शब्द नहीं। कुंजियाँ: {"name": ग्राहक का नाम (string), "phone": 10 अंकों का मोबाइल नंबर (string), "amount": बकाया रकम (number, ₹ के बिना)}',
      "जो साफ़ न दिखे उसे JSON से छोड़ दो। अंदाज़ा मत लगाओ।",
    ].join("\n");
  }
  return [
    "यह फ़ोटो किसी बिल, रसीद या ई-कॉमर्स सेल के हिसाब की है। इसमें से ये जानकारी पढ़ो।",
    'सिर्फ़ JSON लौटाओ, कोई और शब्द नहीं। कुंजियाँ: {"platform": "Meesho" या "Flipkart" या "Amazon" या "अन्य", "costPrice": खरीद मूल्य (number), "sellingPrice": बिक्री मूल्य (number), "commissionPercent": कमीशन % (number), "shippingCost": शिपिंग खर्च (number), "gstPercent": GST % (number)}',
    "जो साफ़ न दिखे उसे JSON से छोड़ दो। अंदाज़ा मत लगाओ।",
  ].join("\n");
}

export type FormFields = Record<string, string | number>;

// Number ya "1,250" / "₹ 499" jaise string ko number banata hai. Na ho to null.
function toNumber(value: unknown): number | null {
  if (typeof value === "number") return Number.isFinite(value) ? value : null;
  if (typeof value === "string") {
    const n = Number(value.replace(/[,₹\s]/g, ""));
    return Number.isFinite(n) ? n : null;
  }
  return null;
}

// Jawab mein se pehla { ... } object nikalta hai. Na mile ya JSON galat ho to null.
function extractJsonObject(raw: string): Record<string, unknown> | null {
  const start = raw.indexOf("{");
  const end = raw.lastIndexOf("}");
  if (start < 0 || end <= start) return null;
  try {
    const parsed: unknown = JSON.parse(raw.slice(start, end + 1));
    if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) return null;
    return parsed as Record<string, unknown>;
  } catch {
    return null;
  }
}

function inRange(n: number | null, min: number, max: number): n is number {
  return n !== null && n >= min && n <= max;
}

// AI ke jawab se sirf sahi khaane lautaata hai. Khaali object ka matlab: kuch nahi bhara.
export function sanitizeFormFields(form: FormId, raw: string): FormFields {
  const obj = extractJsonObject(raw);
  if (obj === null) return {};
  const out: FormFields = {};

  if (form === "udhar_reminder") {
    if (typeof obj.name === "string") {
      const name = obj.name.trim();
      if (Array.from(name).length >= 2 && Array.from(name).length <= MAX_NAME_CHARS) out.name = name;
    }
    if (typeof obj.phone === "string" || typeof obj.phone === "number") {
      let digits = String(obj.phone).replace(/\D/g, "");
      if (digits.length === 12 && digits.startsWith("91")) digits = digits.slice(2);
      if (digits.length === 10) out.phone = digits;
    }
    const amount = toNumber(obj.amount);
    if (inRange(amount, 1, MAX_MONEY)) out.amount = amount;
    return out;
  }

  if (typeof obj.platform === "string" && (PLATFORMS as readonly string[]).includes(obj.platform)) {
    out.platform = obj.platform;
  }
  const cost = toNumber(obj.costPrice);
  if (inRange(cost, 1, MAX_MONEY)) out.costPrice = cost;
  const sell = toNumber(obj.sellingPrice);
  if (inRange(sell, 1, MAX_MONEY)) out.sellingPrice = sell;
  const commission = toNumber(obj.commissionPercent);
  if (inRange(commission, 0, 100)) out.commissionPercent = commission;
  const shipping = toNumber(obj.shippingCost);
  if (inRange(shipping, 0, MAX_MONEY)) out.shippingCost = shipping;
  const gst = toNumber(obj.gstPercent);
  if (inRange(gst, 0, 40)) out.gstPercent = gst;
  return out;
}

// Base64 ki upper limit (lagbhag 2 MB ki tasveer). Isse badi file nahi jaati.
export const MAX_IMAGE_BASE64_CHARS = 3_000_000;
export const IMAGE_MIME_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;
export type ImageMime = (typeof IMAGE_MIME_TYPES)[number];

export function parseImageInput(value: unknown): { mimeType: ImageMime; base64: string } | null {
  if (typeof value !== "object" || value === null) return null;
  const v = value as Record<string, unknown>;
  if (typeof v.mimeType !== "string" || !(IMAGE_MIME_TYPES as readonly string[]).includes(v.mimeType)) return null;
  if (typeof v.base64 !== "string" || v.base64.length === 0 || v.base64.length > MAX_IMAGE_BASE64_CHARS) return null;
  if (!/^[A-Za-z0-9+/=\r\n]+$/.test(v.base64)) return null;
  return { mimeType: v.mimeType as ImageMime, base64: v.base64 };
}
