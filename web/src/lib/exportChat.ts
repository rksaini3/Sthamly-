// Sthamly AI web: chat ko file ya print mein badalne ke helpers. Sab kuch browser mein hota hai, server nahi.

import { parseMarkdown, safeHref, type Block, type Inline } from "./markdown";

// Print ke liye: jawab ka markdown (**bold**, list, table, code) HTML bankar dikhe, kachcha text nahi.
function inlineToHtml(nodes: Inline[]): string {
  return nodes
    .map((n) => {
      switch (n.t) {
        case "text":
          return escapeHtml(n.v);
        case "b":
          return `<strong>${inlineToHtml(n.c)}</strong>`;
        case "i":
          return `<em>${inlineToHtml(n.c)}</em>`;
        case "code":
          return `<code>${escapeHtml(n.v)}</code>`;
        case "math":
          return `<code>${escapeHtml(n.v)}</code>`;
        case "a": {
          const href = safeHref(n.href);
          return href !== null ? `<a href="${escapeHtml(href)}">${inlineToHtml(n.c)}</a>` : inlineToHtml(n.c);
        }
      }
    })
    .join("");
}

function blockToHtml(b: Block): string {
  switch (b.t) {
    case "p":
      return `<p>${inlineToHtml(b.c)}</p>`;
    case "h":
      return `<p class="h${b.level}"><strong>${inlineToHtml(b.c)}</strong></p>`;
    case "ul":
      return `<ul>${b.items.map((it) => `<li>${inlineToHtml(it)}</li>`).join("")}</ul>`;
    case "ol":
      return `<ol>${b.items.map((it) => `<li>${inlineToHtml(it)}</li>`).join("")}</ol>`;
    case "table":
      return `<table><thead><tr>${b.head.map((c) => `<th>${inlineToHtml(c)}</th>`).join("")}</tr></thead><tbody>${b.rows
        .map((r) => `<tr>${r.map((c) => `<td>${inlineToHtml(c)}</td>`).join("")}</tr>`)
        .join("")}</tbody></table>`;
    case "code":
      return `<pre><code>${escapeHtml(b.v)}</code></pre>`;
    case "img":
      return `<p>[तस्वीर]</p>`;
  }
}

// Jawab ka markdown -> print-safe HTML. Sab text escape hota hai.
export function markdownToPrintHtml(text: string): string {
  return parseMarkdown(text).map(blockToHtml).join("");
}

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
      const body2 =
        m.role === "assistant" && body.length > 0
          ? markdownToPrintHtml(body) + (extra ? `<p>${escapeHtml(extra)}</p>` : "")
          : `<div class="plain">${escapeHtml(text)}</div>`;
      return `<section class="msg ${m.role}"><div class="who">${escapeHtml(label)}</div><div class="txt">${body2}</div></section>`;
    })
    .join("\n");
  const safeTitle = escapeHtml(title.trim() || "Sthamly चैट");
  return `<!doctype html><html lang="hi"><head><meta charset="utf-8"><title>${safeTitle}</title>
<style>
  body { font-family: system-ui, "Noto Sans Devanagari", sans-serif; color: #141413; margin: 24px; font-size: 13pt; line-height: 1.55; }
  h1 { font-size: 18pt; margin: 0 0 16px; font-weight: 600; }
  .msg { margin: 0 0 14px; break-inside: avoid; }
  .who { font-size: 10pt; color: #5e5d59; margin-bottom: 2px; }
  .plain { white-space: pre-wrap; }
  .txt p { margin: 0 0 8px; }
  .txt ul, .txt ol { margin: 0 0 8px; padding-left: 22px; }
  .txt .h1, .txt .h2, .txt .h3 { font-size: 14pt; margin: 10px 0 4px; }
  .txt pre { white-space: pre-wrap; background: #f5f4ef; padding: 8px; border-radius: 6px; font-size: 11pt; }
  .txt code { font-family: ui-monospace, monospace; font-size: 11pt; }
  .txt table { width: 100%; border-collapse: collapse; margin: 6px 0 10px; table-layout: fixed; font-size: 11.5pt; }
  .txt th, .txt td { border: 1px solid #c9c6bb; padding: 5px 7px; text-align: left; vertical-align: top; overflow-wrap: anywhere; }
  .txt th { background: #f0eee6; font-weight: 600; }
  .txt thead { display: table-header-group; }
  .txt tr { break-inside: avoid; }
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
