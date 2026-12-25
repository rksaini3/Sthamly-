// Sthamly AI web: home par ab sirf WhatsApp payment reminder ka card hai. Baaki categories aur tools hata diye gaye.
// Har shabd dono bhashaon mein: hi (Hindi), en (English).

import type { SupportedLanguage } from "./languages";

type Localized = Record<SupportedLanguage, string>;

export type HomeCategoryId = "voice" | "seller" | "general" | "shop" | "creator" | "farmer" | "study" | "tutor" | "legal" | "govt" | "developer" | "research" | "writer" | "financial";

export type HomeIconName = "chat" | "image" | "doc" | "chart";

export interface HomeTool {
  id: string;
  title: Localized;
  hint: Localized;
  // Card dabane par input mein ye shuruaati text aata hai. Khaali ho to sirf focus.
  prompt: Localized;
  icon: HomeIconName;
  // Tasveer chahiye: card dabane par photo ka menu khulta hai.
  photo?: boolean;
  // Ye card chat ki jagah is app-path par le jaata hai.
  route?: string;
}

export const WHATSAPP_REMINDER_TOOL: HomeTool = {
  id: "whatsapp_payment_reminder",
  title: { hi: "WhatsApp पेमेंट रिमाइंडर", en: "WhatsApp payment reminder" },
  hint: { hi: "बकाया पेमेंट की याद दिलाने वाला मैसेज", en: "A polite message for pending payment" },
  prompt: { hi: "", en: "" },
  icon: "doc",
  route: "/whatsapp-payment-reminder",
};
