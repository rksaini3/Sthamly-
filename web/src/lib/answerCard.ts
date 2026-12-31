// Sthamly AI web: jawab ka share card (1080 × 1920 PNG). Neeche ke "शेयर" se banta hai, user ke tap par।
// Har baar alag rang aur alag layout chunta hai (pickVariant), taki card ek jaisa na lage।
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
// boxW / boxH: text ka dabba (layout ke hisab se alag ho sakta hai)।
export function answerLayout(
  text: string,
  measure: (size: number, s: string) => number,
  boxW: number = TEXT_W,
  boxH: number = TEXT_H,
): AnswerLayout {
  const clean = text.trim();
  if (clean.length === 0) return { size: SIZES[0]!, lines: [] };
  let last: AnswerLayout = { size: SIZES[SIZES.length - 1]!, lines: [] };
  for (const size of SIZES) {
    const lineH = Math.round(size * 1.5);
    const maxLines = Math.floor(boxH / lineH);
    const res = wrapWords(clean, boxW, (s) => measure(size, s), maxLines);
    last = { size, lines: res.lines };
    if (!res.overflow) return last;
  }
  // Sabse chhote size par bhi nahi aaya: aakhri line ke aage "…"।
  const lines = [...last.lines];
  lines[lines.length - 1] = `${lines[lines.length - 1] ?? ""}…`;
  return { size: last.size, lines };
}

// ---- Rang (palette) aur layout ----

export interface CardPalette {
  name: string;
  top: string; // background gradient, upar
  bottom: string; // background gradient, neeche
  accent: string; // decor, band, quote mark
  onAccent: string; // accent par likha text
  panel: string; // safed (ya rang ka) panel
  ink: string; // panel ke andar ka text
  light: string; // background par likha text (logo, brand, footer)
}

export const PALETTES: readonly CardPalette[] = [
  { name: "teal", top: "#0b4f49", bottom: "#0b6b62", accent: "#f5c542", onAccent: "#14161a", panel: "#ffffff", ink: "#14161a", light: "#ffffff" },
  { name: "sunset", top: "#7a1f3d", bottom: "#e4572e", accent: "#ffd166", onAccent: "#2b1020", panel: "#fff8f0", ink: "#2b1020", light: "#fff8f0" },
  { name: "midnight", top: "#141e46", bottom: "#2c3e8f", accent: "#ff6b9a", onAccent: "#ffffff", panel: "#f4f6ff", ink: "#141e46", light: "#f4f6ff" },
  { name: "saffron", top: "#9a3412", bottom: "#f59e0b", accent: "#111827", onAccent: "#fffbeb", panel: "#fffbeb", ink: "#1f2937", light: "#ffffff" },
  { name: "forest", top: "#14532d", bottom: "#4d7c0f", accent: "#fde047", onAccent: "#1a2e05", panel: "#f7fee7", ink: "#1a2e05", light: "#f7fee7" },
  { name: "noir", top: "#0f0f10", bottom: "#2b2b30", accent: "#00e5ff", onAccent: "#0f0f10", panel: "#1c1c21", ink: "#f5f5f5", light: "#f5f5f5" },
];

// panel: safed panel par jawab। band: upar rang ki patti, neeche khula jawab। quote: bina panel, bade quote mark ke saath।
export type CardLayout = "panel" | "band" | "quote";
export const LAYOUTS: readonly CardLayout[] = ["panel", "band", "quote"];

export interface CardVariant {
  palette: number;
  layout: number;
}

// Random rang + layout chunta hai। rand test mein badla ja sakta hai।
export function pickVariant(rand: () => number = Math.random): CardVariant {
  return {
    palette: Math.floor(rand() * PALETTES.length),
    layout: Math.floor(rand() * LAYOUTS.length),
  };
}

// Pichhle se alag naya look। Kuch koshish ke baad bhi same aaye to palette agla le lete hain।
export function nextVariant(current: CardVariant, rand: () => number = Math.random): CardVariant {
  for (let i = 0; i < 20; i++) {
    const v = pickVariant(rand);
    if (v.palette !== current.palette || v.layout !== current.layout) return v;
  }
  return { palette: (current.palette + 1) % PALETTES.length, layout: current.layout };
}

// Har layout mein text ka dabba (x, y, chaudai, unchai)।
const BOX: Record<CardLayout, { x: number; y: number; w: number; h: number }> = {
  panel: { x: 110, y: 440, w: 900, h: 1100 },
  band: { x: 90, y: 560, w: 900, h: 1180 },
  quote: { x: 90, y: 560, w: 900, h: 1180 },
};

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

export async function renderAnswerCardPng(answer: string, variant: CardVariant = pickVariant()): Promise<Blob> {
  const logo = await loadLogo();
  const canvas = document.createElement("canvas");
  canvas.width = CARD_W;
  canvas.height = CARD_H;
  const ctx = canvas.getContext("2d");
  if (!ctx) return Promise.reject(new Error("canvas_unavailable"));

  const palette = PALETTES[variant.palette] ?? PALETTES[0]!;
  const layout = LAYOUTS[variant.layout] ?? LAYOUTS[0]!;
  const box = BOX[layout];

  const text = stripMarkdown(answer);
  const lay = answerLayout(
    text,
    (size, s) => {
      ctx.font = `500 ${size}px ${FONT}`;
      return ctx.measureText(s).width;
    },
    box.w,
    box.h,
  );

  drawBackground(ctx, palette);

  if (layout === "panel") {
    drawLogo(ctx, logo, 40);
    drawBrand(ctx, palette.light, 320);
    ctx.fillStyle = palette.panel;
    roundRect(ctx, 60, 360, CARD_W - 120, 1260, 32);
    ctx.fill();
    drawLines(ctx, lay, box, palette.ink);
  } else if (layout === "band") {
    ctx.fillStyle = palette.accent;
    ctx.fillRect(0, 0, CARD_W, 460);
    drawLogo(ctx, logo, 40);
    drawBrand(ctx, palette.onAccent, 330);
    drawLines(ctx, lay, box, palette.light);
  } else {
    drawLogo(ctx, logo, 40);
    drawBrand(ctx, palette.light, 320);
    ctx.fillStyle = palette.accent;
    ctx.font = `700 260px ${FONT}`;
    ctx.textAlign = "right";
    ctx.fillText("\u201C", CARD_W - 90, 500);
    drawLines(ctx, lay, box, palette.light);
  }

  ctx.textAlign = "center";
  ctx.fillStyle = palette.light;
  ctx.font = `500 38px ${FONT}`;
  ctx.fillText("Made with Sthamly AI · sthamly.com", CARD_W / 2, 1790);

  return new Promise((resolve, reject) => {
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("png_failed"))), "image/png");
  });
}

function drawBackground(ctx: CanvasRenderingContext2D, p: CardPalette): void {
  const bg = ctx.createLinearGradient(0, 0, 0, CARD_H);
  bg.addColorStop(0, p.top);
  bg.addColorStop(1, p.bottom);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, CARD_W, CARD_H);
  // Halke gol shape: rang ko thoda ubharne ke liye
  ctx.save();
  ctx.globalAlpha = 0.14;
  ctx.fillStyle = p.accent;
  ctx.beginPath();
  ctx.arc(CARD_W - 40, 240, 300, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(40, CARD_H - 260, 240, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// Upar safed badge par logo (teal/rang par saaf dikhe)। y = badge ka upar wala kinara।
function drawLogo(ctx: CanvasRenderingContext2D, logo: HTMLImageElement | null, y: number): void {
  ctx.fillStyle = "#ffffff";
  roundRect(ctx, CARD_W / 2 - 100, y, 200, 200, 40);
  ctx.fill();
  if (logo) ctx.drawImage(logo, CARD_W / 2 - 84, y + 16, 168, 168);
}

function drawBrand(ctx: CanvasRenderingContext2D, color: string, baseline: number): void {
  ctx.textAlign = "center";
  ctx.fillStyle = color;
  ctx.font = `700 64px ${FONT}`;
  ctx.fillText("Sthamly", CARD_W / 2, baseline);
}

function drawLines(ctx: CanvasRenderingContext2D, lay: AnswerLayout, box: { x: number; y: number }, color: string): void {
  ctx.textAlign = "left";
  ctx.fillStyle = color;
  ctx.font = `500 ${lay.size}px ${FONT}`;
  const lineH = Math.round(lay.size * 1.5);
  let y = box.y + lay.size;
  for (const line of lay.lines) {
    ctx.fillText(line, box.x, y);
    y += lineH;
  }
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
