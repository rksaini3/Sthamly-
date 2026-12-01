// Sthamly AI web: build ke waqt public pages ka static HTML banane ke liye (pre-rendering).
// Google aur Bing bina JavaScript ke bhi content padh sakein. Ye sirf wahi pages hain jinka content fixed hai.
// Chat, login aur private pages yahan nahi hain. scripts/prerender.mjs isse chalakar dist/ mein HTML likhta hai.

import type { ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { StaticRouter } from "react-router-dom";
import { FaqPage } from "./pages/FaqPage";
import { ToolPage } from "./pages/ToolPage";
import { SeoToolsPage } from "./pages/SeoToolsPage";
import { TOOL_PAGES } from "./lib/toolPages";
import { pageForPath } from "./lib/seo";

export const PRERENDER_PATHS: string[] = [...TOOL_PAGES.map((t) => t.path), "/faq", "/seo-tools"];

function elementFor(path: string): ReactElement {
  if (path === "/faq") return <FaqPage />;
  if (path === "/seo-tools") return <SeoToolsPage />;
  const tool = TOOL_PAGES.find((t) => t.path === path);
  return <ToolPage slug={tool?.slug} />;
}

// Us path ka rendered HTML (body ke andar ka hissa).
export function renderBody(path: string): string {
  return renderToStaticMarkup(<StaticRouter location={path}>{elementFor(path)}</StaticRouter>);
}

// Us path ka title aur description, wahi jo client par PageMeta lagata hai.
export function headFor(path: string): { title: string; description: string; url: string } {
  const def = pageForPath(path);
  return { title: def.title, description: def.description, url: `https://www.sthamly.com${path}` };
}
