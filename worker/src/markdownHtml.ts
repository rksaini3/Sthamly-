// Sthamly AI Worker — Markdown ko chhapne layak A4 HTML mein badalna (dastavez ke liye).
// Sirf wo saadhaa subset: #/##/### shirshak, bullet, **bold**, saadhaa paragraph, pipe table. HTML sab escape hota hai.

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

// Ek line ke andar: **bold** aur `code`. Pehle escape, phir markup.
function inline(text: string): string {
  return escapeHtml(text)
    .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
    .replace(/`([^`]+)`/g, "<code>$1</code>");
}

function isTableRow(line: string): boolean {
  return /^\s*\|.*\|\s*$/.test(line);
}

function isDivider(line: string): boolean {
  return /^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?\s*$/.test(line);
}

function splitRow(line: string): string[] {
  return line.trim().replace(/^\|/, "").replace(/\|$/, "").split("|").map((c) => c.trim());
}

export function markdownToHtml(md: string, title: string): string {
  const lines = md.replace(/\r\n/g, "\n").split("\n");
  const out: string[] = [];
  let list = false;
  let para: string[] = [];

  const closeList = () => {
    if (list) {
      out.push("</ul>");
      list = false;
    }
  };
  const flushPara = () => {
    if (para.length) {
      out.push(`<p>${inline(para.join(" "))}</p>`);
      para = [];
    }
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i] ?? "";
    const trimmed = line.trim();

    if (trimmed === "") {
      flushPara();
      closeList();
      continue;
    }
    if (trimmed === "---") {
      flushPara();
      closeList();
      out.push("<hr>");
      continue;
    }
    const heading = /^(#{1,3})\s+(.*)$/.exec(trimmed);
    if (heading) {
      flushPara();
      closeList();
      const level = heading[1]!.length;
      out.push(`<h${level}>${inline(heading[2]!)}</h${level}>`);
      continue;
    }
    if (isTableRow(line) && isDivider(lines[i + 1] ?? "")) {
      flushPara();
      closeList();
      const head = splitRow(line);
      i += 1;
      const rows: string[][] = [];
      while (i + 1 < lines.length && isTableRow(lines[i + 1] ?? "")) {
        i += 1;
        rows.push(splitRow(lines[i] ?? ""));
      }
      out.push("<table><thead><tr>" + head.map((c) => `<th>${inline(c)}</th>`).join("") + "</tr></thead><tbody>");
      for (const r of rows) out.push("<tr>" + r.map((c) => `<td>${inline(c)}</td>`).join("") + "</tr>");
      out.push("</tbody></table>");
      continue;
    }
    const bullet = /^[-*•]\s+(.*)$/.exec(trimmed);
    if (bullet) {
      flushPara();
      if (!list) {
        out.push("<ul>");
        list = true;
      }
      out.push(`<li>${inline(bullet[1]!)}</li>`);
      continue;
    }
    closeList();
    para.push(trimmed);
  }
  flushPara();
  closeList();

  return [
    "<!doctype html>",
    '<html lang="hi"><head><meta charset="utf-8">',
    '<meta name="viewport" content="width=device-width, initial-scale=1">',
    `<title>${escapeHtml(title)}</title>`,
    "<style>",
    "@page{size:A4;margin:14mm}",
    "body{font-family:system-ui,'Noto Sans Devanagari',sans-serif;color:#111;background:#fff;max-width:180mm;margin:0 auto;padding:16px;line-height:1.6;font-size:12pt}",
    "h1{font-size:20pt;margin:0 0 10px}h2{font-size:15pt;margin:18px 0 8px}h3{font-size:12.5pt;margin:14px 0 6px}",
    "p{margin:6px 0}ul{margin:6px 0 6px 20px;padding:0}li{margin:3px 0}",
    "table{width:100%;border-collapse:collapse;margin:10px 0;font-size:11pt}th,td{border:1px solid #888;padding:5px 7px;text-align:left}th{background:#f2f2f2}",
    "hr{border:0;border-top:1px solid #bbb;margin:16px 0}",
    "@media print{body{padding:0}}",
    "</style></head><body>",
    ...out,
    "</body></html>",
  ].join("\n");
}
