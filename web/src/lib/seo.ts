// Sthamly AI web: har page ka title, description, robots, canonical aur share (OG / Twitter) tags.
// Ye tags route badalne par PageMeta component set karta hai. Google JavaScript chalakar padhta hai, isliye ye kaam karte hain.
// Social app (WhatsApp, Facebook) pehla HTML padhte hain, jo index.html ka hai. Isliye index.html mein bhi default tags hain.
// Chat conversation ke URL user-specific hain, isliye noindex. Login aur private pages bhi noindex.
// Naya public page jodne par: PAGES mein entry, public/sitemap.xml mein URL, aur public/robots.txt check karein.

export const SITE_URL = "https://www.sthamly.com";
const OG_IMAGE = `${SITE_URL}/og-image.png`;
const SITE_NAME = "Sthamly AI";

export interface PageDef {
  title: string;
  description: string;
  indexable: boolean;
  // Canonical path (sirf indexable pages ke liye).
  path: string;
}

export const PAGES = {
  chat: {
    title: "Sthamly AI: छोटे दुकानदारों के लिए हिंदी AI सहायक",
    description:
      "Sthamly AI: हिंदी और हिंग्लिश में छोटे दुकानदारों का AI सहायक। सवाल पूछें, प्रोडक्ट फ़ोटो बदलें, और Meesho लिस्टिंग बनाएँ।",
    indexable: true,
    path: "/chat",
  },
  create: {
    title: "फ़ोटो और लिस्टिंग बनाएँ · Sthamly AI",
    description:
      "प्रोडक्ट की फ़ोटो साफ़ करें, मॉडल पर पहनाएँ, और Meesho के लिए SEO लिस्टिंग लिखें। Sthamly AI पर हिंदी और हिंग्लिश में।",
    indexable: true,
    path: "/create",
  },
  plans: {
    title: "प्लान और क्रेडिट · Sthamly AI",
    description:
      "Sthamly AI के प्लान और क्रेडिट देखें। चैट, फ़ोटो एडिट और लिस्टिंग के लिए अपने काम के हिसाब से प्लान चुनें।",
    indexable: true,
    path: "/plans",
  },
  login: {
    title: "लॉग-इन · Sthamly AI",
    description: "Sthamly AI में लॉग-इन करें।",
    indexable: false,
    path: "/login",
  },
  private: {
    title: SITE_NAME,
    description: "Sthamly AI: हिंदी और हिंग्लिश में छोटे दुकानदारों का AI सहायक।",
    indexable: false,
    path: "/",
  },
  notFound: {
    title: "पेज नहीं मिला · Sthamly AI",
    description: "यह पेज नहीं मिला। Sthamly AI के मुख्य पेज पर जाएँ।",
    indexable: false,
    path: "/",
  },
} satisfies Record<string, PageDef>;

const PRIVATE_EXACT = ["/usage", "/settings", "/gallery", "/notebook", "/qr", "/"];

// Path se page tay karta hai. Trailing slash hata kar milaata hai.
export function pageForPath(pathname: string): PageDef {
  const p = pathname.replace(/\/+$/, "") || "/";

  if (p === "/chat") return PAGES.chat;
  if (p.startsWith("/chat/")) return PAGES.private;
  if (p === "/create") return PAGES.create;
  if (p === "/plans") return PAGES.plans;
  if (p === "/login") return PAGES.login;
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