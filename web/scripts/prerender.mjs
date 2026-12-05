// Build ke baad chalta hai: dist/index.html ko template maan kar har public page ka HTML likhta hai.
// Har page ko apna title, description, canonical aur Open Graph tags milte hain, aur body mein asli content.
// Sthamly web: React ka client-side app wahi rahta hai, wo load hote hi screen sambhal leta hai.
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const dist = join(root, "dist");
const { PRERENDER_PATHS, renderBody, headFor } = await import(join(root, "dist-server", "prerender.js"));

const escapeAttr = (s) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
const escapeText = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

// Main CSS (sirf ~9 KB compressed) ko HTML mein inline karte hain, taaki stylesheet ka alag round trip na lage (render-blocking kam ho).
let template = readFileSync(join(dist, "index.html"), "utf8");
const cssLink = template.match(/<link rel="stylesheet"[^>]*href="(\/assets\/[^"]+\.css)"[^>]*>/);
if (cssLink) {
  const css = readFileSync(join(dist, cssLink[1]), "utf8");
  if (!css.includes("</style")) {
    template = template.replace(cssLink[0], () => `<style>${css}</style>`);
    writeFileSync(join(dist, "index.html"), template);
    console.log("inlined CSS", cssLink[1]);
  }
}

function setMeta(html, attr, key, value) {
  const re = new RegExp(`(<meta\\s+${attr}="${key}"[\\s\\S]*?content=")[^"]*(")`);
  if (!re.test(html)) return html;
  return html.replace(re, (_m, a, b) => `${a}${escapeAttr(value)}${b}`);
}

function buildPage(path) {
  const head = headFor(path);
  let html = template;
  html = html.replace(/<html lang="[^"]*"/, `<html lang="${head.lang}"`);
  html = html.replace(/<title>[\s\S]*?<\/title>/, `<title>${escapeText(head.title)}</title>`);
  html = setMeta(html, "name", "description", head.description);
  html = html.replace(/(<link\s+rel="canonical"\s+href=")[^"]*(")/, (_m, a, b) => `${a}${escapeAttr(head.url)}${b}`);
  html = setMeta(html, "property", "og:url", head.url);
  html = setMeta(html, "property", "og:title", head.title);
  html = setMeta(html, "property", "og:description", head.description);
  html = setMeta(html, "name", "twitter:title", head.title);
  html = setMeta(html, "name", "twitter:description", head.description);
  html = setMeta(html, "property", "og:locale", head.lang === "en" ? "en_IN" : "hi_IN");
  // hreflang: Hindi aur English ka page ek-dusre se jude, taaki Google sahi bhasha ka page dikhaye.
  if (head.alternates.length > 0) {
    const tags = head.alternates
      .map((a) => `<link rel="alternate" hreflang="${a.hreflang}" href="${escapeAttr(a.href)}" />`)
      .join("\n    ");
    html = html.replace("</head>", `    ${tags}\n  </head>`);
  }
  const body = renderBody(path);
  html = html.replace(/<div id="root">[\s\S]*?<\/div>\s*(?=<noscript>)/, `<div id="root">${body}</div>\n    `);
  return html;
}

for (const path of PRERENDER_PATHS) {
  const out = join(dist, path, "index.html");
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, buildPage(path));
  console.log("prerendered", path);
}
