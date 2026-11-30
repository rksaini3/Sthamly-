// Sthamly AI web: udhaar (baaki) ka WhatsApp sandesh. AI nahi, taiyaar vaakya: tez, muft, aur hamesha sahi.

export type Tone = "polite" | "normal" | "strict";
export type DueChoice = "today" | "tomorrow" | "in3";

export const TONE_LABEL: Record<Tone, string> = { polite: "विनम्र", normal: "सामान्य", strict: "सख्त" };
export const DUE_LABEL: Record<DueChoice, string> = { today: "आज", tomorrow: "कल", in3: "3 दिन में" };

// Naam aur rakam sahi ho to null, warna Hindi mein galti.
export function validateUdhaar(name: string, amount: number): string | null {
  if (name.trim().length === 0) return "ग्राहक का नाम लिखें।";
  if (!Number.isFinite(amount) || amount <= 0) return "बकाया राशि सही लिखें।";
  return null;
}

export function buildUdhaarMessage(input: { name: string; amount: number; due: string; tone: Tone }): string {
  const name = input.name.trim();
  const amt = `₹${input.amount}`;
  if (input.tone === "polite") {
    return `नमस्ते ${name} जी, आपका ${amt} बकाया है। कृपया ${input.due} तक भुगतान कर दें। धन्यवाद।`;
  }
  if (input.tone === "strict") {
    return `${name}, आपका ${amt} बकाया है, जो ${input.due} तक चुकाना ज़रूरी है। कृपया समय पर भुगतान करें।`;
  }
  return `${name}, आपका ${amt} बकाया है। ${input.due} तक भुगतान कर दें।`;
}

// WhatsApp link. Naam 10 ank ka ho to 91 jodte hain. Naam na ho to contact chunne ka screen khulta hai.
export function whatsappLink(message: string, phone?: string): string {
  const digits = (phone ?? "").replace(/\D/g, "");
  const number = digits.length === 10 ? `91${digits}` : digits;
  const base = number.length > 0 ? `https://wa.me/${number}` : "https://wa.me/";
  return `${base}?text=${encodeURIComponent(message)}`;
}
