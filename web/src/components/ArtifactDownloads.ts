// Sthamly AI web: artifact ki download options. Sab browser mein banta hai (koi server call nahi).
import { deckToPptx } from "../lib/deckToPptx";
import { parseDeckFromSlidesHtml } from "../lib/deckFromHtml";

export interface DownloadOption {
  id: "html" | "pdf" | "png" | "pptx" | "zip";
  label: string;
  hint: string;
}

// Kaunse formats dikhen: HTML hamesha; PDF hamesha (print dialog se); PPTX sirf presentation par.
export function downloadOptionsFor(code: string): DownloadOption[] {
  const opts: DownloadOption[] = [
    { id: "html", label: "HTML", hint: "वेब पेज, इमेज और कोड के साथ" },
    { id: "pdf", label: "PDF", hint: "A4 पेज पर, प्रिंट डायलॉग से" },
    { id: "png", label: "PNG (तस्वीर)", hint: "पेज का एक स्क्रीनशॉट, 1080 px चौड़ा" },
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

// PNG: HTML ko SVG foreignObject mein dal kar canvas par banate hain. Script nahi chalte, animation ka shuru wala
// frame aata hai, aur bahar ke CDN (Tailwind, fonts) nahi lagte. Yeh saaf-saaf seema hai.
export async function htmlToPngBlob(code: string, width = 1080, height = 1920): Promise<Blob> {
  const doc = new DOMParser().parseFromString(code, "text/html");
  doc.querySelectorAll("script, link[rel='stylesheet']").forEach((el) => el.remove());
  const css = Array.from(doc.querySelectorAll("style")).map((el) => el.textContent ?? "").join("\n");
  const bodyHtml = doc.body ? doc.body.innerHTML : code;
  const xhtml = `<div xmlns="http://www.w3.org/1999/xhtml" style="width:${width}px;height:${height}px;overflow:hidden">`
    + `<style>${css.replace(/<\/style/gi, "<\\/style")}</style>${bodyHtml}</div>`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">`
    + `<foreignObject width="100%" height="100%">${xhtml}</foreignObject></svg>`;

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
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("no_canvas");
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(img, 0, 0);
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("tainted"))), "image/png");
  });
}

export async function downloadPng(code: string, title: string): Promise<boolean> {
  try {
    const blob = await htmlToPngBlob(code);
    saveBlob(blob, safeFileName(title, "png"));
    return true;
  } catch {
    return false;
  }
}
