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

const template = readFileSync(join(dist, "index.html"), "utf8");

function setMeta(html, attr, key, value) {
  const re = new RegExp(`(<meta\\s+${attr}="${key}"[\\s\\S]*?content=")[^"]*(")`);
  if (!re.test(html)) return html;
  return html.replace(re, (_m, a, b) => `${a}${escapeAttr(value)}${b}`);
}

function buildPage(path) {
  const head = headFor(path);
  let html = template;
  html = html.replace(/<title>[\s\S]*?<\/title>/, `<title>${escapeText(head.title)}</title>`);
  html = setMeta(html, "name", "description", head.description);
  html = html.replace(/(<link\s+rel="canonical"\s+href=")[^"]*(")/, (_m, a, b) => `${a}${escapeAttr(head.url)}${b}`);
  html = setMeta(html, "property", "og:url", head.url);
  html = setMeta(html, "property", "og:title", head.title);
  html = setMeta(html, "property", "og:description", head.description);
  html = setMeta(html, "name", "twitter:title", head.title);
  html = setMeta(html, "name", "twitter:description", head.description);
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
