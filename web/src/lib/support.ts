// Sthamly AI web: "सहायता" aur "फ़ीडबैक" ke link. Yahan apna WhatsApp number aur email bharein.
// Khaali chhodne par wo button "जल्द" dikhega aur band rahega.

// WhatsApp number: 10 ank (jaise 9XXXXXXXXX), ya 91 ke saath.
export const SUPPORT_WHATSAPP = "7266088920";
// Feedback ke liye email (jaise support@yourdomain.com).
export const FEEDBACK_EMAIL = "rajasaini22086@gmail.com";

export function supportHref(): string | null {
  const digits = SUPPORT_WHATSAPP.replace(/\D/g, "");
  if (digits.length < 10) return null;
  const full = digits.length === 10 ? `91${digits}` : digits;
  const text = encodeURIComponent("नमस्ते, मुझे Sthamly AI में मदद चाहिए।");
  return `https://wa.me/${full}?text=${text}`;
}

export function feedbackHref(): string | null {
  const email = FEEDBACK_EMAIL.trim();
  if (!email.includes("@")) return null;
  return `mailto:${email}?subject=${encodeURIComponent("Sthamly AI feedback")}`;
}
