// Sthamly AI web: jawab ka share card (1080 × 1920 PNG). Neeche ke "शेयर" se banta hai, user ke tap par।
// Card ka dhaanche: upar canvas se bana visual, beech mein chhota title, neeche chhota nishkarsh।
// Har baar rang, visual aur layout random badalte hain, taki card ek jaisa na lage।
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
const TITLE_SIZES = [80, 72, 64, 56];
const BODY_SIZES = [52, 48, 44, 40, 36];
const TITLE_MAX_CHARS = 90;
const BODY_MAX_CHARS = 320;
const FONT = `"Noto Sans Devanagari", "Segoe UI", system-ui, sans-serif`;

export interface AnswerLayout {
  size: number;
  lines: string[];
}

// Font size aur lines tay karta hai। measure(size, text) = us size par text ki chaudai।
// boxW / boxH: text ka dabba। sizes: kis size se shuru karke chhota karna hai।
export function answerLayout(
  text: string,
  measure: (size: number, s: string) => number,
  boxW: number = TEXT_W,
  boxH: number = TEXT_H,
  sizes: readonly number[] = SIZES,
): AnswerLayout {
  const clean = text.trim();
  if (clean.length === 0) return { size: sizes[0]!, lines: [] };
  let last: AnswerLayout = { size: sizes[sizes.length - 1]!, lines: [] };
  for (const size of sizes) {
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

// Jawab ko do hisson mein todta hai: pehli line title, baaki chhota nishkarsh।
export function splitCard(answer: string): { title: string; body: string } {
  const lines = stripMarkdown(answer)
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);
  const titleAll = lines[0] ?? "";
  const title = clipChars(titleAll, TITLE_MAX_CHARS);
  const body = clipChars(lines.slice(1).join(" "), BODY_MAX_CHARS);
  return { title, body };
}

function clipChars(s: string, max: number): string {
  const chars = Array.from(s);
  if (chars.length <= max) return s;
  return `${chars.slice(0, max).join("").trimEnd()}…`;
}

// ---- Rang (palette), visual aur layout ----

export interface CardPalette {
  name: string;
  top: string; // background gradient, upar
  bottom: string; // background gradient, neeche
  accent: string; // visual ka rang
  onAccent: string; // visual ke andar ki shape ka rang
  panel: string; // safed (ya rang ka) panel
  ink: string; // panel ke andar ka text
  light: string; // background par likha text (brand, title, footer)
}

export const PALETTES: readonly CardPalette[] = [
  { name: "teal", top: "#0b4f49", bottom: "#0b6b62", accent: "#f5c542", onAccent: "#14161a", panel: "#ffffff", ink: "#14161a", light: "#ffffff" },
  { name: "sunset", top: "#7a1f3d", bottom: "#e4572e", accent: "#ffd166", onAccent: "#2b1020", panel: "#fff8f0", ink: "#2b1020", light: "#fff8f0" },
  { name: "midnight", top: "#141e46", bottom: "#2c3e8f", accent: "#ff6b9a", onAccent: "#ffffff", panel: "#f4f6ff", ink: "#141e46", light: "#f4f6ff" },
  { name: "saffron", top: "#9a3412", bottom: "#f59e0b", accent: "#111827", onAccent: "#fffbeb", panel: "#fffbeb", ink: "#1f2937", light: "#ffffff" },
  { name: "forest", top: "#14532d", bottom: "#4d7c0f", accent: "#fde047", onAccent: "#1a2e05", panel: "#f7fee7", ink: "#1a2e05", light: "#f7fee7" },
  { name: "noir", top: "#0f0f10", bottom: "#2b2b30", accent: "#00e5ff", onAccent: "#0f0f10", panel: "#1c1c21", ink: "#f5f5f5", light: "#f5f5f5" },
];

// panel: safed panel par title aur nishkarsh। band: poori chaudai ka visual, neeche khula text। quote: visual ke neeche bada quote mark।
export type CardLayout = "panel" | "band" | "quote";
export const LAYOUTS: readonly CardLayout[] = ["panel", "band", "quote"];

// Visual ka andaaz: rings (gol), bars (bar chart), waves (lehren), tiles (chaukor)।
export type CardVisual = "rings" | "bars" | "waves" | "tiles";
export const VISUALS: readonly CardVisual[] = ["rings", "bars", "waves", "tiles"];

export interface CardVariant {
  palette: number;
  layout: number;
  visual: number;
}

// Random rang, layout aur visual chunta hai। rand test mein badla ja sakta hai।
export function pickVariant(rand: () => number = Math.random): CardVariant {
  return {
    palette: Math.floor(rand() * PALETTES.length),
    layout: Math.floor(rand() * LAYOUTS.length),
    visual: Math.floor(rand() * VISUALS.length),
  };
}

// Pichhle se alag naya look। Kuch koshish ke baad bhi same aaye to palette agla le lete hain।
export function nextVariant(current: CardVariant, rand: () => number = Math.random): CardVariant {
  for (let i = 0; i < 20; i++) {
    const v = pickVariant(rand);
    if (v.palette !== current.palette || v.layout !== current.layout || v.visual !== current.visual) return v;
  }
  return { ...current, palette: (current.palette + 1) % PALETTES.length };
}

// Har layout mein title, nishkarsh aur visual ki jagah।
interface Geometry {
  visual: { x: number; y: number; w: number; h: number; r: number };
  brandY: number;
  title: { x: number; y: number; w: number; h: number };
  body: { x: number; y: number; w: number; h: number };
  panel?: { x: number; y: number; w: number; h: number };
  quoteMarkX?: number;
}

const GEOMETRY: Record<CardLayout, Geometry> = {
  panel: {
    visual: { x: 60, y: 60, w: CARD_W - 120, h: 700, r: 40 },
    brandY: 840,
    panel: { x: 60, y: 900, w: CARD_W - 120, h: 840 },
    title: { x: 110, y: 940, w: 860, h: 330 },
    body: { x: 110, y: 1300, w: 860, h: 400 },
  },
  band: {
    visual: { x: 0, y: 0, w: CARD_W, h: 760, r: 0 },
    brandY: 840,
    title: { x: 90, y: 900, w: 900, h: 340 },
    body: { x: 90, y: 1260, w: 900, h: 460 },
  },
  quote: {
    visual: { x: 60, y: 60, w: CARD_W - 120, h: 700, r: 40 },
    brandY: 840,
    title: { x: 90, y: 920, w: 760, h: 330 },
    body: { x: 90, y: 1300, w: 900, h: 400 },
    quoteMarkX: CARD_W - 120,
  },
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
  const layoutName = LAYOUTS[variant.layout] ?? LAYOUTS[0]!;
  const visualName = VISUALS[variant.visual] ?? VISUALS[0]!;
  const g = GEOMETRY[layoutName];
  const { title, body } = splitCard(answer);

  const titleLay = answerLayout(
    title,
    (size, s) => {
      ctx.font = `700 ${size}px ${FONT}`;
      return ctx.measureText(s).width;
    },
    g.title.w,
    g.title.h,
    TITLE_SIZES,
  );
  const bodyLay = answerLayout(
    body,
    (size, s) => {
      ctx.font = `500 ${size}px ${FONT}`;
      return ctx.measureText(s).width;
    },
    g.body.w,
    g.body.h,
    BODY_SIZES,
  );

  drawBackground(ctx, palette);
  drawVisual(ctx, palette, visualName, g.visual);
  drawLogoSmall(ctx, logo, 90, g.brandY);

  if (g.panel) {
    ctx.fillStyle = palette.panel;
    roundRect(ctx, g.panel.x, g.panel.y, g.panel.w, g.panel.h, 32);
    ctx.fill();
  }
  const textColor = g.panel ? palette.ink : palette.light;

  if (g.quoteMarkX !== undefined) {
    ctx.textAlign = "right";
    ctx.fillStyle = palette.accent;
    ctx.font = `700 220px ${FONT}`;
    ctx.fillText("\u201D", g.quoteMarkX, g.title.y + 200);
  }

  drawLines(ctx, titleLay, g.title, textColor);
  drawLines(ctx, bodyLay, g.body, textColor);

  ctx.textAlign = "center";
  ctx.fillStyle = palette.light;
  ctx.font = `500 36px ${FONT}`;
  ctx.fillText("sthamly.com", CARD_W / 2, 1820);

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
}

// Upar ka visual canvas se banta hai: koi photo ya font nahi chahiye।
function drawVisual(
  ctx: CanvasRenderingContext2D,
  p: CardPalette,
  kind: CardVisual,
  box: { x: number; y: number; w: number; h: number; r: number },
): void {
  ctx.save();
  roundRect(ctx, box.x, box.y, box.w, box.h, box.r);
  ctx.fillStyle = p.accent;
  ctx.fill();
  ctx.clip();

  const cx = box.x + box.w / 2;
  const cy = box.y + box.h / 2;
  ctx.fillStyle = p.onAccent;
  ctx.strokeStyle = p.onAccent;

  if (kind === "rings") {
    for (let i = 1; i <= 6; i++) {
      ctx.globalAlpha = 0.18 + i * 0.07;
      ctx.lineWidth = 22;
      ctx.beginPath();
      ctx.arc(cx, cy, 70 + i * 52, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    ctx.beginPath();
    ctx.arc(cx, cy, 70, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === "bars") {
    const n = 7;
    const gap = 36;
    const bw = (box.w - 160 - gap * (n - 1)) / n;
    const heights = [0.3, 0.45, 0.35, 0.6, 0.5, 0.8, 0.95];
    for (let i = 0; i < n; i++) {
      const bh = (box.h - 160) * heights[i]!;
      const bx = box.x + 80 + i * (bw + gap);
      ctx.globalAlpha = 0.55 + i * 0.06;
      roundRect(ctx, bx, box.y + box.h - 80 - bh, bw, bh, 18);
      ctx.fill();
    }
  } else if (kind === "waves") {
    for (let i = 0; i < 5; i++) {
      ctx.globalAlpha = 0.25 + i * 0.14;
      ctx.lineWidth = 26;
      ctx.beginPath();
      for (let x = box.x; x <= box.x + box.w; x += 8) {
        const y = cy + Math.sin((x - box.x) / 110 + i * 0.7) * 70 + (i - 2) * 64;
        if (x === box.x) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
  } else {
    const cols = 4;
    const rows = 3;
    const size = 120;
    const gap = 28;
    const gridW = cols * size + (cols - 1) * gap;
    const gridH = rows * size + (rows - 1) * gap;
    const x0 = cx - gridW / 2;
    const y0 = cy - gridH / 2;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        ctx.globalAlpha = ((r * cols + c) % 5) * 0.16 + 0.2;
        roundRect(ctx, x0 + c * (size + gap), y0 + r * (size + gap), size, size, 28);
        ctx.fill();
      }
    }
  }

  ctx.restore();
}

// Chhota logo aur brand ka naam, bayein taraf।
function drawLogoSmall(ctx: CanvasRenderingContext2D, logo: HTMLImageElement | null, x: number, y: number): void {
  if (logo) ctx.drawImage(logo, x, y, 90, 90);
  ctx.textAlign = "left";
  ctx.font = `700 52px ${FONT}`;
  ctx.fillStyle = "#ffffff";
  ctx.fillText("Sthamly", x + 110, y + 66);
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
