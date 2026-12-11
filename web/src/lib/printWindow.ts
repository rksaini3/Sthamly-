// Sthamly AI web: PDF ke liye print window. Browser ka "PDF mein save" use hota hai (server par koi PDF nahi banti).
// Popup blocker se bachne ke liye window click ke turant andar (sync) khulti hai; content baad mein likha jata hai.

const PRINT_CSS = `
@page { size: A4; margin: 14mm; }
* { box-sizing: border-box; }
body { margin: 0; font-family: Arial, "Nirmala UI", system-ui, sans-serif; color: #14162e; font-size: 11.5pt; line-height: 1.6; }
.print-page { max-width: 100%; overflow-wrap: anywhere; }
.print-page h1, .print-page h2, .print-page h3 { color: #14162e; line-height: 1.3; margin: 0.8em 0 0.4em; }
.print-page img { max-width: 100%; height: auto; }
.print-page pre { white-space: pre-wrap; font-size: 9pt; background: #f4f5fa; padding: 8px; border-radius: 6px; }
.print-page table { border-collapse: collapse; width: 100%; }
.print-page th, .print-page td { border: 1px solid #c9cbd9; padding: 4px 6px; text-align: left; vertical-align: top; }
.print-page a { color: inherit; text-decoration: none; }
.print-foot { margin-top: 10mm; font-size: 9pt; color: #6b6f86; }
`;

function escapeText(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

// Jawab ka print page. bodyHtml sirf React ke render kiye HTML ka clone hota hai (script aur buttons hata kar).
export function answerDocument(title: string, bodyHtml: string): string {
  return `<!doctype html><html lang="hi"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escapeText(title)}</title><style>${PRINT_CSS}</style></head><body><main class="print-page">${bodyHtml}</main><footer class="print-foot">Sthamly AI</footer></body></html>`;
}

// Jo window click par khuli, usme document likhkar print dialog kholte hain.
export function writeAndPrint(win: Window, html: string, printDelayMs = 500): void {
  win.document.open();
  win.document.write(html);
  win.document.close();
  win.setTimeout(() => {
    try {
      win.focus();
      win.print();
    } catch {
      // Browser ne print band kiya: user window se khud PDF save kar sakta hai.
    }
  }, printDelayMs);
}

// Click ke andar turant call karein. null ho to popup block hua hai.
export function openPrintWindow(): Window | null {
  return window.open("about:blank", "_blank");
}
