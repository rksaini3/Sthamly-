// Sthamly AI web: build ke waqt public pages ka static HTML banane ke liye (pre-rendering).
// Google aur Bing bina JavaScript ke bhi content padh sakein. Har indexable page ka apna title, description, canonical aur hreflang hona zaroori hai,
// warna static HTML mein sab pages ka canonical homepage ban jaata hai (Google inhe duplicate maan leta hai).
// Jin pages ka content fixed hai, unka body bhi likha jaata hai. Baaki (chat, plans, legal) ka sirf head likha jaata hai.
// Chat conversation aur private pages yahan nahi hain. scripts/prerender.mjs isse chalakar dist/ mein HTML likhta hai.

import type { ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { StaticRouter } from "react-router-dom";
import { FaqPage } from "./pages/FaqPage";
import { HomeLanding } from "./pages/HomeLanding";
import { ToolPage } from "./pages/ToolPage";
import { TOOL_PAGES } from "./lib/toolPages";
import { TOOL_PAGES_EN } from "./lib/toolPagesEn";
import { alternatesFor, pageForPath, type Alternate } from "./lib/seo";

// Sirf indexable public pages. /chat/:id, /login aur private pages noindex hain, unhe yahan nahi likhte.
export const PRERENDER_PATHS: string[] = [
  "/",
  "/en",
  "/en/faq",
  ...TOOL_PAGES.map((t) => t.path),
  ...TOOL_PAGES_EN.map((t) => t.path),
  "/faq",
  "/chat",
  "/create",
  "/plans",
  "/terms",
  "/privacy",
  "/refund",
  "/contact",
  "/delete-account",
];

function elementFor(path: string): ReactElement | null {
  if (path === "/") return <HomeLanding />;
  if (path === "/en") return <HomeLanding lang="en" />;
  if (path === "/faq") return <FaqPage />;
  if (path === "/en/faq") return <FaqPage lang="en" />;
  const tool = TOOL_PAGES.find((t) => t.path === path);
  if (tool) return <ToolPage slug={tool.slug} />;
  const toolEn = TOOL_PAGES_EN.find((t) => t.path === path);
  if (toolEn) return <ToolPage slug={toolEn.slug} lang="en" />;
  return null;
}

// Us path ka rendered HTML (body ke andar ka hissa). Jis page ka content fixed nahi, uska body khaali rehta hai.
export function renderBody(path: string): string {
  const el = elementFor(path);
  if (!el) return "";
  return renderToStaticMarkup(<StaticRouter location={path}>{el}</StaticRouter>);
}

// Us path ka title, description, bhasha, canonical URL aur hreflang links. Wahi jo client par PageMeta lagata hai.
export function headFor(path: string): {
  title: string;
  description: string;
  url: string;
  lang: "hi" | "en";
  alternates: Alternate[];
} {
  const def = pageForPath(path);
  return {
    title: def.title,
    description: def.description,
    url: `https://www.sthamly.com${path}`,
    lang: def.lang ?? "hi",
    alternates: alternatesFor(path) ?? [],
  };
}
