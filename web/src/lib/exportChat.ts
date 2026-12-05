// Sthamly AI web: chat ko file ya print mein badalne ke helpers. Sab kuch browser mein hota hai, server nahi.

export interface ExportMessage {
  role: "user" | "assistant";
  content: string;
  image?: string;
  attachment?: unknown;
}

export const EXPORT_USER_LABEL = "आप";
export const EXPORT_ASSISTANT_LABEL = "Sthamly";

// HTML mein daalne se pehle khatarnak characters ko escape karo.
export function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

// File ka naam: letters, matra (Hindi ke), numbers, space aur -, lambai 40 tak.
export function exportFileBase(title: string): string {
  const cleaned = Array.from(title.replace(/[^\p{L}\p{M}\p{N} _-]+/gu, " ").replace(/\s+/g, " ").trim())
    .slice(0, 40)
    .join("")
    .trim();
  return cleaned.length > 0 ? cleaned : "sthamly-chat";
}

// Plain text: har sandesh ek block mein, label ke saath. Tasveer ka sirf nishan.
export function chatToText(title: string, messages: ExportMessage[]): string {
  const lines: string[] = [title.trim() || "Sthamly चैट", ""];
  for (const m of messages) {
    const label = m.role === "user" ? EXPORT_USER_LABEL : EXPORT_ASSISTANT_LABEL;
    const body = m.content.trim();
    const extra = m.image ? "[तस्वीर]" : m.attachment ? "[फ़ाइल]" : "";
    const text = [body, extra].filter((x) => x.length > 0).join("\n");
    if (text.length === 0) continue;
    lines.push(`${label}:`, text, "");
  }
  return lines.join("\n");
}

// Print ke liye ek saaf HTML page. Browser ka "Save as PDF" isi se PDF banata hai.
export function chatToPrintHtml(title: string, messages: ExportMessage[]): string {
  const blocks = messages
    .filter((m) => m.content.trim().length > 0 || m.image || m.attachment)
    .map((m) => {
      const label = m.role === "user" ? EXPORT_USER_LABEL : EXPORT_ASSISTANT_LABEL;
      const body = m.content.trim();
      const extra = m.image ? "[तस्वीर]" : m.attachment ? "[फ़ाइल]" : "";
      const text = [body, extra].filter((x) => x.length > 0).join("\n");
      return `<section class="msg ${m.role}"><div class="who">${escapeHtml(label)}</div><div class="txt">${escapeHtml(text)}</div></section>`;
    })
    .join("\n");
  const safeTitle = escapeHtml(title.trim() || "Sthamly चैट");
  return `<!doctype html><html lang="hi"><head><meta charset="utf-8"><title>${safeTitle}</title>
<style>
  body { font-family: system-ui, "Noto Sans Devanagari", sans-serif; color: #141413; margin: 24px; font-size: 13pt; line-height: 1.55; }
  h1 { font-size: 18pt; margin: 0 0 16px; font-weight: 600; }
  .msg { margin: 0 0 14px; break-inside: avoid; }
  .who { font-size: 10pt; color: #5e5d59; margin-bottom: 2px; }
  .txt { white-space: pre-wrap; }
  .user .txt { background: #f0eee6; padding: 8px 10px; border-radius: 8px; }
</style></head><body><h1>${safeTitle}</h1>${blocks}</body></html>`;
}

export function downloadText(filename: string, text: string): void {
  const blob = new Blob(["﻿", text], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${filename}.txt`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// Chhupa iframe khol kar print dialog. Popup block nahi hota.
export function printHtml(html: string): void {
  const frame = document.createElement("iframe");
  frame.setAttribute("aria-hidden", "true");
  frame.style.position = "fixed";
  frame.style.right = "0";
  frame.style.bottom = "0";
  frame.style.width = "0";
  frame.style.height = "0";
  frame.style.border = "0";
  document.body.appendChild(frame);
  const doc = frame.contentWindow?.document;
  if (!doc || !frame.contentWindow) {
    frame.remove();
    return;
  }
  doc.open();
  doc.write(html);
  doc.close();
  frame.contentWindow.focus();
  frame.contentWindow.print();
  setTimeout(() => frame.remove(), 1500);
}
