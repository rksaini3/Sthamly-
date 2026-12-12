// Sthamly AI web: artifact ki download options. Sab browser mein banta hai (koi server call nahi).
import { deckToPptx } from "../lib/deckToPptx";
import { parseDeckFromSlidesHtml } from "../lib/deckFromHtml";

export interface DownloadOption {
  id: "png1" | "png2" | "pdf" | "html" | "zip" | "pptx";
  label: string;
  hint: string;
}

// Claude ke download menu jaisa: PNG 1x, PNG 2x, PDF, HTML, फ़ाइलें; presentation par PPTX bhi.
export function downloadOptionsFor(code: string): DownloadOption[] {
  const opts: DownloadOption[] = [
    { id: "png1", label: "PNG 1×", hint: "1280 px चौड़ा, पूरी लंबाई" },
    { id: "png2", label: "PNG 2×", hint: "2560 px चौड़ा, पूरी लंबाई (बहुत लंबा हो तो नीचे का हिस्सा कट सकता है)" },
    { id: "pdf", label: "PDF", hint: "A4 पेजों पर, प्रिंट डायलॉग से" },
    { id: "html", label: "HTML", hint: "एक फ़ाइल, इमेज और कोड के साथ" },
    { id: "zip", label: "फ़ाइलें (ZIP)", hint: "index.html, styles.css, script.js अलग-अलग" },
  ];
  if (parseDeckFromSlidesHtml(code) !== null) {
    opts.push({ id: "pptx", label: "PPTX", hint: "PowerPoint फ़ाइल, हर स्लाइड अलग" });
  }
  return opts;
}

export function safeFileName(title: string, ext: string): string {
  const base = title.replace(/[^\p{L}\p{N} _-]+/gu, " ").trim().slice(0, 60) || "sthamly";
  return `${base}.${ext}`;
}

export function saveBlob(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function downloadHtmlFile(code: string, title: string) {
  saveBlob(new Blob([code], { type: "text/html;charset=utf-8" }), safeFileName(title, "html"));
}

// PDF: naye tab mein paper-size wala HTML khulta hai aur print dialog se "PDF mein save" hota hai.
export function printAsPdf(code: string): boolean {
  const blob = new Blob([code], { type: "text/html;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const win = window.open(url, "_blank");
  if (!win) {
    URL.revokeObjectURL(url);
    return false;
  }
  win.addEventListener("load", () => win.print());
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
  return true;
}

export async function downloadPptx(code: string, title: string): Promise<boolean> {
  const parsed = parseDeckFromSlidesHtml(code);
  if (parsed === null) return false;
  const blob = await deckToPptx(parsed.deck, parsed.images);
  saveBlob(blob, safeFileName(parsed.deck.title || title, "pptx"));
  return true;
}

export function titleFromCode(code: string): string {
  const m = /<title>([^<]{1,200})<\/title>/i.exec(code);
  return m?.[1]?.trim() || "प्रीव्यू";
}

const PNG_WIDTH = 1280;
// Canvas ki pixel seema (iPhone Safari ~16.7 million): lambai isi se kam hoti hai.
const PNG_MAX_PIXELS = 16_000_000;

// Script aur bahar ki stylesheet hatao: naap aur PNG dono mein ek hi saaf HTML use ho.
function renderableHtml(code: string): Document {
  const doc = new DOMParser().parseFromString(code, "text/html");
  doc.querySelectorAll("script, link[rel='stylesheet']").forEach((el) => el.remove());
  return doc;
}

// Page ki asli lambai: chhupe iframe mein (bina script, sirf same-origin read ke liye) width par rakh kar naapte hain.
async function measurePageHeight(code: string, width: number, maxHeight: number): Promise<number> {
  const frame = document.createElement("iframe");
  frame.setAttribute("sandbox", "allow-same-origin");
  frame.setAttribute("aria-hidden", "true");
  frame.style.cssText = `position:fixed;left:-10000px;top:0;width:${width}px;height:900px;border:0;visibility:hidden`;
  frame.srcdoc = "<!doctype html>" + renderableHtml(code).documentElement.outerHTML;
  document.body.appendChild(frame);
  try {
    await new Promise<void>((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error("measure_timeout")), 8000);
      frame.onload = () => {
        clearTimeout(timer);
        resolve();
      };
    });
    const doc = frame.contentDocument;
    if (!doc) throw new Error("no_doc");
    const h = Math.max(doc.documentElement.scrollHeight, doc.body ? doc.body.scrollHeight : 0);
    return Math.min(Math.max(h, 320), maxHeight);
  } finally {
    frame.remove();
  }
}

// PNG: HTML ko SVG foreignObject mein dal kar canvas par banate hain. Script nahi chalte, aur bahar ke CDN
// (Tailwind, fonts) nahi lagte. Yeh saaf-saaf seema hai; animation ka shuru wala frame aata hai.
export async function htmlToPngBlob(code: string, scale: 1 | 2 = 1): Promise<Blob> {
  const width = PNG_WIDTH;
  const maxHeight = Math.floor(PNG_MAX_PIXELS / (width * scale));
  const height = await measurePageHeight(code, width, maxHeight);

  const doc = renderableHtml(code);
  const css = Array.from(doc.querySelectorAll("style")).map((el) => el.textContent ?? "").join("\n");
  const bodyHtml = doc.body ? doc.body.innerHTML : code;
  const xhtml = `<div xmlns="http://www.w3.org/1999/xhtml" style="width:${width}px;height:${height}px;overflow:hidden">`
    + `<style>${css.replace(/<\/style/gi, "<\\/style")}</style>${bodyHtml}</div>`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width * scale}" height="${height * scale}" viewBox="0 0 ${width} ${height}">`
    + `<foreignObject width="${width}" height="${height}">${xhtml}</foreignObject></svg>`;

  const img = new Image();
  const url = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml;charset=utf-8" }));
  try {
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error("render_failed"));
      img.src = url;
    });
  } finally {
    URL.revokeObjectURL(url);
  }
  const canvas = document.createElement("canvas");
  canvas.width = width * scale;
  canvas.height = height * scale;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("no_canvas");
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("tainted"))), "image/png");
  });
}

export async function downloadPng(code: string, title: string, scale: 1 | 2 = 1): Promise<boolean> {
  try {
    const blob = await htmlToPngBlob(code, scale);
    saveBlob(blob, safeFileName(scale === 2 ? `${title} 2x` : title, "png"));
    return true;
  } catch {
    return false;
  }
}
