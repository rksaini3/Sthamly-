// Sthamly AI web: jawab ka share card (1080 × 1920 PNG). Neeche ke "शेयर" se banta hai, user ke tap par।
// Markdown saaf karke jawab ka text card par likhte hain। Lamba ho to font chhota, aakhir mein "…"।
import { CARD_H, CARD_W, wrapWords } from "./achievementCard";


// Markdown ke nishan hatata hai, taaki card par # ** ``` na dikhein।
export function stripMarkdown(src: string): string {
  // Table: separator line (|---|---|) hata do, baaki row mein | ko " · " bana do।
  const noTables = src
    .split("\n")
    .filter((line) => !/^\s*\|?\s*:?-{2,}[\s|:-]*$/.test(line))
    .map((line) => (line.includes("|") ? line.replace(/^\s*\|/, "").replace(/\|\s*$/, "").split("|").map((c) => c.trim()).filter(Boolean).join(" · ") : line))
    .join("\n");
  return noTables
    .replace(/```[\s\S]*?```/g, (m) => m.replace(/```[^\n]*\n?/g, "").replace(/```/g, ""))
    .replace(/`([^`]*)`/g, "$1")
    .replace(/!?\[([^\]]*)\]\(([^)]*)\)/g, "$1 ($2)")
    .replace(/^\s{0,3}#{1,6}\s+/gm, "")
    .replace(/^\s*>\s?/gm, "")
    .replace(/^\s*[-*+]\s+/gm, "• ")
    .replace(/(\*\*|__)(.*?)\1/g, "$2")
    .replace(/(\*|_)(.*?)\1/g, "$2")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

const TEXT_W = 900;
const TEXT_H = 1100;
const SIZES = [54, 48, 42, 38, 34];
const FONT = `"Noto Sans Devanagari", "Segoe UI", system-ui, sans-serif`;

export interface AnswerLayout {
  size: number;
  lines: string[];
}

// Font size aur lines tay karta hai। measure(size, text) = us size par text ki chaudai।
export function answerLayout(text: string, measure: (size: number, s: string) => number): AnswerLayout {
  const clean = text.trim();
  if (clean.length === 0) return { size: SIZES[0]!, lines: [] };
  let last: AnswerLayout = { size: SIZES[SIZES.length - 1]!, lines: [] };
  for (const size of SIZES) {
    const lineH = Math.round(size * 1.5);
    const maxLines = Math.floor(TEXT_H / lineH);
    const res = wrapWords(clean, TEXT_W, (s) => measure(size, s), maxLines);
    last = { size, lines: res.lines };
    if (!res.overflow) return last;
  }
  // Sabse chhote size par bhi nahi aaya: aakhri line ke aage "…"।
  const lines = [...last.lines];
  lines[lines.length - 1] = `${lines[lines.length - 1] ?? ""}…`;
  return { size: last.size, lines };
}

// Browser mein PNG banata hai।
// Sthamly ka logo (public/brand-logo.png). Load na ho to card logo ke bina banta hai.
function loadLogo(): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = "/brand-logo.png";
  });
}

export async function renderAnswerCardPng(answer: string): Promise<Blob> {
  const logo = await loadLogo();
  const canvas = document.createElement("canvas");
  canvas.width = CARD_W;
  canvas.height = CARD_H;
  const ctx = canvas.getContext("2d");
  if (!ctx) return Promise.reject(new Error("canvas_unavailable"));

  const text = stripMarkdown(answer);
  const layout = answerLayout(text, (size, s) => {
    ctx.font = `500 ${size}px ${FONT}`;
    return ctx.measureText(s).width;
  });

  const bg = ctx.createLinearGradient(0, 0, 0, CARD_H);
  bg.addColorStop(0, "#0b4f49");
  bg.addColorStop(1, "#0b6b62");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, CARD_W, CARD_H);

  // Logo: upar safed badge par (teal background par saaf dikhe)
  if (logo) {
    ctx.fillStyle = "#ffffff";
    roundRect(ctx, CARD_W / 2 - 100, 40, 200, 200, 40);
    ctx.fill();
    ctx.drawImage(logo, CARD_W / 2 - 84, 56, 168, 168);
  }

  ctx.textAlign = "center";
  ctx.fillStyle = "#ffffff";
  ctx.font = `700 64px ${FONT}`;
  ctx.fillText("Sthamly", CARD_W / 2, 320);

  // Safed panel par jawab
  ctx.fillStyle = "#ffffff";
  roundRect(ctx, 60, 360, CARD_W - 120, 1260, 32);
  ctx.fill();

  ctx.textAlign = "left";
  ctx.fillStyle = "#14161a";
  ctx.font = `500 ${layout.size}px ${FONT}`;
  const lineH = Math.round(layout.size * 1.5);
  let y = 440 + layout.size;
  for (const line of layout.lines) {
    ctx.fillText(line, 110, y);
    y += lineH;
  }

  ctx.textAlign = "center";
  ctx.fillStyle = "#ffffff";
  ctx.font = `500 38px ${FONT}`;
  ctx.fillText("Made with Sthamly AI · sthamly.com", CARD_W / 2, 1790);

  return new Promise((resolve, reject) => {
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("png_failed"))), "image/png");
  });
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
