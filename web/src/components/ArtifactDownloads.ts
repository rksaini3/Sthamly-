// Sthamly AI web: artifact ki download options. Sab browser mein banta hai (koi server call nahi).
import { deckToPptx } from "../lib/deckToPptx";
import { parseDeckFromSlidesHtml } from "../lib/deckFromHtml";

export interface DownloadOption {
  id: "html" | "pdf" | "pptx" | "zip";
  label: string;
  hint: string;
}

// Kaunse formats dikhen: HTML hamesha; PDF hamesha (print dialog se); PPTX sirf presentation par.
export function downloadOptionsFor(code: string): DownloadOption[] {
  const opts: DownloadOption[] = [
    { id: "html", label: "HTML", hint: "वेब पेज, इमेज और कोड के साथ" },
    { id: "pdf", label: "PDF", hint: "A4 पेज पर, प्रिंट डायलॉग से" },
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
