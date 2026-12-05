// Sthamly AI web: har page ka title, description, robots, canonical aur share (OG / Twitter) tags.
// Ye tags route badalne par PageMeta component set karta hai. Google JavaScript chalakar padhta hai, isliye ye kaam karte hain.
// Social app (WhatsApp, Facebook) pehla HTML padhte hain, jo index.html ka hai. Isliye index.html mein bhi default tags hain.
// Chat conversation ke URL user-specific hain, isliye noindex. Login aur private pages bhi noindex.
// Naya public page jodne par: PAGES mein entry, public/sitemap.xml mein URL, aur public/robots.txt check karein.

import { TOOL_META } from "./toolMeta";

export const SITE_URL = "https://www.sthamly.com";
const OG_IMAGE = `${SITE_URL}/og-image.png`;
const SITE_NAME = "Sthamly";

export interface PageDef {
  title: string;
  description: string;
  indexable: boolean;
  // Canonical path (sirf indexable pages ke liye).
  path: string;
}

export const PAGES = {
  home: {
    title: "Sthamly: छोटे दुकानदारों और सेलर के लिए हिंदी सहायक",
    description:
      "Sthamly हिंदी और हिंग्लिश में छोटे दुकानदारों का सहायक है। फ़ोटो भेजें, Meesho लिस्टिंग, ऑफ़र पोस्टर और WhatsApp मैसेज मुफ़्त में बनाएँ।",
    indexable: true,
    path: "/",
  },
  chat: {
    title: "Sthamly: छोटे दुकानदारों के लिए हिंदी सहायक",
    description:
      "Sthamly: हिंदी और हिंग्लिश में छोटे दुकानदारों का सहायक। सवाल पूछें, प्रोडक्ट फ़ोटो बदलें, और Meesho, Amazon, Flipkart जैसे प्लेटफ़ॉर्म के लिए लिस्टिंग बनाएँ।",
    indexable: true,
    path: "/chat",
  },
  create: {
    title: "फ़ोटो और लिस्टिंग बनाएँ · Sthamly",
    description:
      "प्रोडक्ट की फ़ोटो साफ़ करें, मॉडल पर पहनाएँ, और Meesho, Amazon, Flipkart आदि के लिए SEO लिस्टिंग लिखें। Sthamly पर हिंदी और हिंग्लिश में।",
    indexable: true,
    path: "/create",
  },
  plans: {
    title: "प्लान और क्रेडिट · Sthamly",
    description:
      "Sthamly के प्लान और क्रेडिट देखें। चैट, फ़ोटो एडिट और लिस्टिंग के लिए अपने काम के हिसाब से प्लान चुनें।",
    indexable: true,
    path: "/plans",
  },
  login: {
    title: "लॉग-इन · Sthamly",
    description: "Sthamly में लॉग-इन करें।",
    indexable: false,
    path: "/login",
  },
  private: {
    title: SITE_NAME,
    description: "Sthamly: हिंदी और हिंग्लिश में छोटे दुकानदारों का सहायक।",
    indexable: false,
    path: "/",
  },
  terms: {
    title: "नियम और शर्तें · Sthamly",
    description: "Sthamly की सेवा के नियम और शर्तें: खाता बनाना, भुगतान, सही उपयोग और ज़िम्मेदारी। पढ़कर ही सेवा इस्तेमाल करें।",
    indexable: true,
    path: "/terms",
  },
  privacy: {
    title: "गोपनीयता नीति · Sthamly",
    description: "Sthamly आपका डेटा कैसे इकट्ठा करता है, इस्तेमाल करता है, कब तक रखता है और उसे सुरक्षित कैसे रखता है।",
    indexable: true,
    path: "/privacy",
  },
  refund: {
    title: "रिफ़ंड नीति · Sthamly",
    description: "Sthamly के भुगतान, रिफ़ंड और सदस्यता रद्द करने की नीति। किन हालात में पैसे वापस मिलेंगे, यह यहाँ लिखा है।",
    indexable: true,
    path: "/refund",
  },
  contact: {
    title: "संपर्क करें · Sthamly",
    description: "Sthamly से WhatsApp या ईमेल पर संपर्क करें। सवाल, सुझाव, भुगतान की समस्या या सहायता के लिए हम यहाँ हैं।",
    indexable: true,
    path: "/contact",
  },
  deleteAccount: {
    title: "खाता हटाएँ · Sthamly",
    description: "Sthamly पर अपना खाता और उससे जुड़ा डेटा हटाने का पूरा तरीका। हटाने का अनुरोध कैसे भेजें, यह यहाँ है।",
    indexable: true,
    path: "/delete-account",
  },
  faq: {
    title: "अक्सर पूछे सवाल · Sthamly",
    description: "Sthamly के सवाल-जवाब: ऐप कैसे शुरू करें, फ़ोटो और लिस्टिंग, भुगतान, रिफ़ंड, डेटा और खाता हटाने की जानकारी।",
    indexable: true,
    path: "/faq",
  },
  notFound: {
    title: "पेज नहीं मिला · Sthamly",
    description: "यह पेज नहीं मिला। Sthamly के मुख्य पेज पर जाएँ।",
    indexable: false,
    path: "/",
  },
} satisfies Record<string, PageDef>;

const PRIVATE_EXACT = ["/usage", "/settings", "/gallery", "/notebook", "/qr"];

// Path se page tay karta hai. Trailing slash hata kar milaata hai.
export function pageForPath(pathname: string): PageDef {
  const p = pathname.replace(/\/+$/, "") || "/";

  // "/" guest ke liye homepage hai, login user /chat par jaata hai (HomeGate).
  if (p === "/") return PAGES.home;
  if (p === "/chat") return PAGES.chat;
  if (p.startsWith("/chat/")) return PAGES.private;
  if (p === "/create") return PAGES.create;
  if (p === "/plans") return PAGES.plans;
  if (p === "/login") return PAGES.login;
  if (p === "/terms") return PAGES.terms;
  if (p === "/privacy") return PAGES.privacy;
  if (p === "/refund") return PAGES.refund;
  if (p === "/contact") return PAGES.contact;
  if (p === "/delete-account") return PAGES.deleteAccount;
  if (p === "/faq") return PAGES.faq;
  const tool = TOOL_META.find((t) => t.path === p);
  if (tool) return { title: tool.title, description: tool.description, indexable: true, path: tool.path };
  if (PRIVATE_EXACT.includes(p)) return PAGES.private;
  return PAGES.notFound;
}

function setMeta(attr: "name" | "property", key: string, content: string): void {
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement("meta");
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute("content", content);
}

function removeMeta(attr: "name" | "property", key: string): void {
  document.head.querySelector(`meta[${attr}="${key}"]`)?.remove();
}

function setCanonical(href: string | null): void {
  const link = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (href === null) {
    link?.remove();
    return;
  }
  const el = link ?? document.createElement("link");
  if (!link) {
    el.rel = "canonical";
    document.head.appendChild(el);
  }
  el.href = href;
}

// Page ke tags lagata hai. Browser ke DOM mein, React render ke baad.
export function applyPageMeta(page: PageDef): void {
  const url = page.indexable ? `${SITE_URL}${page.path}` : null;

  document.title = page.title;
  setMeta("name", "description", page.description);
  setMeta("name", "robots", page.indexable ? "index, follow" : "noindex, nofollow");
  setCanonical(url);

  setMeta("property", "og:site_name", SITE_NAME);
  setMeta("property", "og:type", "website");
  setMeta("property", "og:locale", "hi_IN");
  setMeta("property", "og:title", page.title);
  setMeta("property", "og:description", page.description);
  setMeta("property", "og:image", OG_IMAGE);
  if (url) setMeta("property", "og:url", url);
  else removeMeta("property", "og:url");

  setMeta("name", "twitter:card", "summary_large_image");
  setMeta("name", "twitter:title", page.title);
  setMeta("name", "twitter:description", page.description);
  setMeta("name", "twitter:image", OG_IMAGE);
}