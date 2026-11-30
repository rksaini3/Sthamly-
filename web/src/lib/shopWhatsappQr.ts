// Sthamly AI web: दुकान के WhatsApp नंबर का QR (पोस्टर और लिंक के लिए). सर्वर की ज़रूरत नहीं।
// QR में wa.me लिंक होता है, जिस पर स्कैन करते ही ग्राहक की WhatsApp चैट उसी नंबर से खुलती है।

// 10 अंक का भारतीय मोबाइल (6-9 से शुरू) या 91 के साथ 12 अंक। बाकी के लिए null।
export function normalizeIndianMobile(input: string): string | null {
  const digits = input.replace(/\D/g, "");
  if (/^[6-9]\d{9}$/.test(digits)) return `91${digits}`;
  if (/^91[6-9]\d{9}$/.test(digits)) return digits;
  return null;
}

export function shopWhatsappLink(fullDigits: string, message: string): string {
  const text = message.trim();
  const base = `https://wa.me/${fullDigits}`;
  return text === "" ? base : `${base}?text=${encodeURIComponent(text)}`;
}
