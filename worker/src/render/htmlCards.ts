// Sthamly AI Worker: WhatsApp status, ख़बर कार्ड aur slide ke HTML templates (Browser Rendering se PNG banta hai).
// Hindi matraayein aur line-wrap browser (Chrome) sambhalta hai. Har user text HTML-escape hota hai.

export function htmlEscape(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

// Bytes ko base64 mein badalta hai, bina stack overflow ke (bade buffer ko tukdon mein).
export function toBase64(bytes: Uint8Array): string {
  let bin = "";
  for (let i = 0; i < bytes.length; i += 0x8000) {
    bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  }
  return btoa(bin);
}

// Font ko HTML ke andar hi embed karte hain, taaki render ke waqt koi network call na ho.
export function fontFaceCss(regular: Uint8Array, bold: Uint8Array): string {
  const face = (weight: number, bytes: Uint8Array) =>
    `@font-face{font-family:"Noto Sans Devanagari";font-weight:${weight};src:url(data:font/ttf;base64,${toBase64(bytes)}) format("truetype");}`;
  return face(400, regular) + face(700, bold);
}

function page(width: number, height: number, fonts: string, body: string, css: string): string {
  return `<!doctype html>
<html lang="hi">
<head>
<meta charset="utf-8">
<style>
${fonts}
*{box-sizing:border-box;margin:0;padding:0}
html,body{width:${width}px;height:${height}px;overflow:hidden}
body{font-family:"Noto Sans Devanagari",sans-serif;-webkit-font-smoothing:antialiased}
${css}
</style>
</head>
<body>${body}</body>
</html>`;
}

export interface NewsCardInput {
  headline: string;
  source: string;
  date: string;
  fonts: string;
}

// 1080 x 1080 ख़बर कार्ड.
export function newsCardHtml(input: NewsCardInput): string {
  const css = `
.card{width:1080px;height:1080px;background:#0f3d33;color:#fff;padding:80px 70px;display:flex;flex-direction:column}
.bar{height:8px;background:#f4c542;border-radius:4px}
.label{margin-top:70px;font-size:44px;font-weight:700;color:#f4c542}
.headline{margin-top:50px;font-size:66px;font-weight:700;line-height:1.35;overflow-wrap:anywhere;text-wrap:pretty}
.meta{margin-top:auto;font-size:36px;color:#cfe7df}
.brand{margin-top:20px;font-size:30px;color:#8fb8ab}`;
  const body = `<div class="card">
<div class="bar"></div>
<div class="label">ताज़ा ख़बर</div>
<div class="headline">${htmlEscape(input.headline)}</div>
<div class="meta">${htmlEscape(input.source)} · ${htmlEscape(input.date)}</div>
<div class="brand">Sthamly</div>
</div>`;
  return page(1080, 1080, input.fonts, body, css);
}

export interface StatusPosterInput {
  title: string;
  message: string;
  fonts: string;
}

// 1080 x 1920 WhatsApp status poster (सुप्रभात, जन्मदिन, त्योहार जैसे).
export function statusPosterHtml(input: StatusPosterInput): string {
  const css = `
.poster{width:1080px;height:1920px;background:#fff4e6;display:flex;flex-direction:column}
.top{height:560px;background:#ff7a59;padding:300px 80px 0;color:#fff;font-size:110px;font-weight:700;line-height:1.3;overflow-wrap:anywhere}
.msg{padding:120px 80px 0;font-size:60px;line-height:1.6;color:#2b2b2b;overflow-wrap:anywhere;text-wrap:pretty}
.brand{margin-top:auto;padding:0 80px 90px;font-size:34px;color:#8a6f5a}`;
  const body = `<div class="poster">
<div class="top">${htmlEscape(input.title)}</div>
<div class="msg">${htmlEscape(input.message)}</div>
<div class="brand">Sthamly</div>
</div>`;
  return page(1080, 1920, input.fonts, body, css);
}
