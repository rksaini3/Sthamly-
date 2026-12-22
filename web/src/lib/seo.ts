// Sthamly AI web: har page ka title, description, robots, canonical aur share (OG / Twitter) tags.
// Ye tags route badalne par PageMeta component set karta hai. Google JavaScript chalakar padhta hai, isliye ye kaam karte hain.
// Social app (WhatsApp, Facebook) pehla HTML padhte hain, jo index.html ka hai. Isliye index.html mein bhi default tags hain.
// Chat conversation ke URL user-specific hain, isliye noindex. Login aur private pages bhi noindex.
// Naya public page jodne par: PAGES mein entry, public/sitemap.xml mein URL, aur public/robots.txt check karein.
// English page (/en...): PAGES_EN aur toolMeta.ts ka TOOL_META_EN. Hindi-English jode PAGE_PAIRS mein hain (hreflang).

import { TOOL_META, TOOL_META_EN, TOOL_PAIRS } from "./toolMeta";

export const SITE_URL = "https://www.sthamly.com";
const OG_IMAGE = `${SITE_URL}/og-image.png`;
const SITE_NAME = "Sthamly";

export type Lang = "hi" | "en";

export interface PageDef {
  title: string;
  description: string;
  indexable: boolean;
  // Canonical path (sirf indexable pages ke liye).
  path: string;
  // Page ki bhasha. Na ho to hindi maani jaati hai.
  lang?: Lang;
  // noindex page par bhi canonical rakhna ho to true (jaise /login: ?ref= wale URL ek hi page par jayein).
  keepCanonical?: boolean;
}

export const PAGES = {
  home: {
    title: "Sthamly – AI Agent Creation Platform | AI Agents for Everyone",
    description:
      "Create your own AI agents with Sthamly. Name your agent, give it a job, connect your apps and chat in Hindi, Hinglish or English.",
    indexable: true,
    path: "/",
  },
  chat: {
    title: "Sthamly Chat: अपना AI एजेंट बनाएँ और बात करें",
    description:
      "Sthamly में हिंदी, हिंग्लिश या English में सवाल पूछें, अपना AI एजेंट बनाएँ और Gmail, Calendar, Sheets जैसे ऐप जोड़कर काम करवाएँ।",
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
    title: "Log in · Sthamly",
    description: "Sign in to your AI workspace, saved notebooks and role-based agents.",
    // Search se bahar: login page search mein nahi aana chahiye. Canonical /login hi rahe.
    indexable: false,
    keepCanonical: true,
    path: "/login",
  },
  private: {
    title: SITE_NAME,
    description: "Sthamly: अपना AI एजेंट बनाएँ। हिंदी, हिंग्लिश और English में।",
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

// English pages. Tool pages ka meta TOOL_META_EN mein hai.
export const PAGES_EN = {
  home: {
    title: "Sthamly – AI Agent Creation Platform | AI Agents for Everyone",
    description:
      "Create your own AI agents with Sthamly. Name your agent, give it a job, connect your apps and chat in Hindi, Hinglish or English.",
    indexable: true,
    path: "/en",
    lang: "en",
  },
  work: {
    title: "The AI Agent for Work · Sthamly",
    description:
      "Product listings, shop ads and payment reminders in seconds.",
    indexable: true,
    path: "/en/work",
    lang: "en",
  },
  studio: {
    title: "Studio · Sthamly",
    description:
      "Reels scripts, YouTube titles, captions and edited product photos in one tap.",
    indexable: true,
    path: "/en/studio",
    lang: "en",
  },
  createAgent: {
    title: "Create Your Own AI Agent · Sthamly",
    description:
      "Create an AI agent with Sthamly: name it, give it instructions, pick the apps it can use and chat in Hindi, Hinglish or English.",
    indexable: true,
    path: "/en/create-ai-agent",
    lang: "en",
  },
  explore: {
    title: "Explore AI Agents · Sthamly",
    description:
      "Start with the Sthamly General agent, connect your apps and create your own AI agents for the work you repeat.",
    indexable: true,
    path: "/en/explore-ai-agents",
    lang: "en",
  },
  howItWorks: {
    title: "How Sthamly Works · AI Agents Made Simple",
    description:
      "Sign in, ask in your own words, create your agent and connect apps like Gmail and Google Calendar. See how Sthamly works step by step.",
    indexable: true,
    path: "/en/how-it-works",
    lang: "en",
  },
  business: {
    title: "AI Agents for Business · Sthamly",
    description:
      "Product listings, shop ads, payment reminders, content and your own AI agents for shops, startups and teams. In Hindi, Hinglish or English.",
    indexable: true,
    path: "/en/ai-agents-for-business",
    lang: "en",
  },
  pricing: {
    title: "Pricing & Plans · Sthamly",
    description:
      "Start free, then pick Basic at ₹299, Pro at ₹499 or Super at ₹1,499 a month. See credits per plan and Team and Enterprise options.",
    indexable: true,
    path: "/en/pricing",
    lang: "en",
  },
  about: {
    title: "About Sthamly · AI Agent Creation Platform",
    description:
      "Sthamly is an AI agent creation platform for people and businesses in India. Create agents, connect apps and work in Hindi, Hinglish or English.",
    indexable: true,
    path: "/en/about",
    lang: "en",
  },
  faq: {
    title: "Frequently asked questions · Sthamly",
    description:
      "Answers about Sthamly: how to start, photos and listings, payments, refunds, data, account deletion and support. In English.",
    indexable: true,
    path: "/en/faq",
    lang: "en",
  },
} satisfies Record<string, PageDef>;

// Hindi aur English ke ek-jaise pages. Index ke hisaab se nahi, path se milaate hain.
export const PAGE_PAIRS: ReadonlyArray<{ hi: string; en: string }> = [
  { hi: "/", en: "/en" },
  { hi: "/faq", en: "/en/faq" },
  ...TOOL_PAIRS,
];

const PRIVATE_EXACT = ["/usage", "/settings", "/gallery", "/notebook", "/qr"];

function normalizePath(pathname: string): string {
  return pathname.replace(/\/+$/, "") || "/";
}

// Path se page tay karta hai. Trailing slash hata kar milaata hai.
export function pageForPath(pathname: string): PageDef {
  const p = normalizePath(pathname);

  // "/" guest ke liye homepage hai, login user /chat par jaata hai (HomeGate).
  if (p === "/") return PAGES.home;
  if (p === "/en") return PAGES_EN.home;
  if (p === "/en/faq") return PAGES_EN.faq;
  if (p === "/en/work") return PAGES_EN.work;
  if (p === "/en/studio") return PAGES_EN.studio;
  if (p === "/en/create-ai-agent") return PAGES_EN.createAgent;
  if (p === "/en/explore-ai-agents") return PAGES_EN.explore;
  if (p === "/en/how-it-works") return PAGES_EN.howItWorks;
  if (p === "/en/ai-agents-for-business") return PAGES_EN.business;
  if (p === "/en/pricing") return PAGES_EN.pricing;
  if (p === "/en/about") return PAGES_EN.about;
  if (p === "/api-docs") return { title: "Sthamly Platform · Sthamly", description: "Build with the Sthamly API and add role-based Hindi and English AI agents to your own apps.", indexable: true, path: "/api-docs" };
  if (p.startsWith("/en/")) {
    const tool = TOOL_META_EN.find((t) => t.path === p);
    if (tool) return { title: tool.title, description: tool.description, indexable: true, path: tool.path, lang: "en" };
    return PAGES.notFound;
  }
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

export interface Alternate {
  hreflang: string;
  href: string;
}

// Hindi aur English ka ek hi page ho to dono ke links (hreflang). Nahi to null.
// x-default Hindi wale page ko jaata hai, kyunki Sthamly ki mukhya bhasha Hindi hai.
export function alternatesFor(path: string): Alternate[] | null {
  const p = normalizePath(path);
  const pair = PAGE_PAIRS.find((x) => x.hi === p || x.en === p);
  if (!pair) return null;
  return [
    { hreflang: "hi", href: `${SITE_URL}${pair.hi}` },
    { hreflang: "en", href: `${SITE_URL}${pair.en}` },
    { hreflang: "x-default", href: `${SITE_URL}${pair.hi}` },
  ];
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

function setAlternates(list: Alternate[] | null): void {
  document.head.querySelectorAll('link[rel="alternate"][hreflang]').forEach((el) => el.remove());
  if (!list) return;
  for (const a of list) {
    const el = document.createElement("link");
    el.rel = "alternate";
    el.hreflang = a.hreflang;
    el.href = a.href;
    document.head.appendChild(el);
  }
}

// Page ke tags lagata hai. Browser ke DOM mein, React render ke baad.
export function applyPageMeta(page: PageDef): void {
  const url = page.indexable || page.keepCanonical ? `${SITE_URL}${page.path}` : null;
  const lang = page.lang ?? "hi";

  document.documentElement.lang = lang;
  document.title = page.title;
  setMeta("name", "description", page.description);
  setMeta("name", "robots", page.indexable ? "index, follow" : "noindex, nofollow");
  setCanonical(url);
  setAlternates(page.indexable ? alternatesFor(page.path) : null);

  setMeta("property", "og:site_name", SITE_NAME);
  setMeta("property", "og:type", "website");
  setMeta("property", "og:locale", lang === "en" ? "en_IN" : "hi_IN");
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
