// Sthamly AI web: build ke waqt public pages ka static HTML banane ke liye (pre-rendering).
// Google aur Bing bina JavaScript ke bhi content padh sakein. Har indexable page ka apna title, description aur canonical hona zaroori hai,
// warna static HTML mein sab pages ka canonical homepage ban jaata hai (Google inhe duplicate maan leta hai).
// Jin pages ka content fixed hai, unka body bhi likha jaata hai. Baaki (chat, plans, legal) ka sirf head likha jaata hai.
// Chat conversation aur private pages yahan nahi hain. scripts/prerender.mjs isse chalakar dist/ mein HTML likhta hai.

import type { ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { StaticRouter } from "react-router-dom";
import { FaqPage } from "./pages/FaqPage";
import { ToolPage } from "./pages/ToolPage";
import { TOOL_PAGES } from "./lib/toolPages";
import { pageForPath } from "./lib/seo";

// Sirf indexable public pages. /chat/:id, /login aur private pages noindex hain, unhe yahan nahi likhte.
export const PRERENDER_PATHS: string[] = [
  ...TOOL_PAGES.map((t) => t.path),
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
  if (path === "/faq") return <FaqPage />;
  const tool = TOOL_PAGES.find((t) => t.path === path);
  if (tool) return <ToolPage slug={tool.slug} />;
  return null;
}

// Us path ka rendered HTML (body ke andar ka hissa). Jis page ka content fixed nahi, uska body khaali rehta hai.
export function renderBody(path: string): string {
  const el = elementFor(path);
  if (!el) return "";
  return renderToStaticMarkup(<StaticRouter location={path}>{el}</StaticRouter>);
}

// Us path ka title aur description, wahi jo client par PageMeta lagata hai.
export function headFor(path: string): { title: string; description: string; url: string } {
  const def = pageForPath(path);
  return { title: def.title, description: def.description, url: `https://www.sthamly.com${path}` };
}
