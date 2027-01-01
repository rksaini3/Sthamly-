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
    brandY: 790,
    panel: { x: 60, y: 920, w: CARD_W - 120, h: 820 },
    title: { x: 110, y: 940, w: 860, h: 330 },
    body: { x: 110, y: 1300, w: 860, h: 400 },
  },
  band: {
    visual: { x: 0, y: 0, w: CARD_W, h: 760, r: 0 },
    brandY: 790,
    title: { x: 90, y: 940, w: 900, h: 340 },
    body: { x: 90, y: 1300, w: 900, h: 420 },
  },
  quote: {
    visual: { x: 60, y: 60, w: CARD_W - 120, h: 700, r: 40 },
    brandY: 790,
    title: { x: 90, y: 940, w: 760, h: 330 },
    body: { x: 90, y: 1300, w: 900, h: 400 },
    quoteMarkX: CARD_W - 120,
  },
};

// ---- Vishay ke hisab se SVG icon (bina AI, bina kharche ke) ----

export type CardTopic = "film" | "sport" | "money" | "health" | "weather" | "tech" | "general";

const TOPIC_RULES: { topic: CardTopic; re: RegExp }[] = [
  { topic: "film", re: /फिल्म|फ़िल्म|बॉक्स ऑफिस|सिनेमा|ओटीटी|movie|film|box office/i },
  { topic: "sport", re: /खेल|मैच|खिलाड़ी|क्रिकेट|बॉक्सिंग|ओलंपिक|फुटबॉल|cricket|match|sport|football|boxing/i },
  { topic: "money", re: /रुपये|रुपए|₹|पैसा|बजट|बाज़ार|बाजार|शेयर|बैंक|महंगाई|कीमत|market|price|bank|budget/i },
  { topic: "health", re: /सेहत|स्वास्थ्य|बीमारी|डॉक्टर|दवा|अस्पताल|health|doctor|medicine|hospital/i },
  { topic: "weather", re: /मौसम|बारिश|ठंड|गर्मी|तापमान|तूफ़ान|तूफान|weather|rain|temperature/i },
  { topic: "tech", re: /तकनीक|फोन|मोबाइल|इंटरनेट|ऐप|एआई|सॉफ्टवेयर|tech|\bapp\b|software|computer|\bAI\b/i },
];

// Jawab ke shabdon se vishay chunta hai। Kuch bhi na mile to general।
export function topicOf(answer: string): CardTopic {
  for (const rule of TOPIC_RULES) {
    if (rule.re.test(answer)) return rule.topic;
  }
  return "general";
}

// fg = icon ka rang, bg = andar ke kat ka rang। viewBox 200×200।
function topicSvg(topic: CardTopic, fg: string, bg: string): string {
  const head = `<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200" viewBox="0 0 200 200">`;
  const body: Record<CardTopic, string> = {
    film: `<rect x="40" y="60" width="120" height="90" rx="10" fill="${fg}"/><circle cx="70" cy="45" r="14" fill="${fg}"/><circle cx="130" cy="45" r="14" fill="${fg}"/><circle cx="100" cy="105" r="22" fill="${bg}"/>`,
    sport: `<circle cx="100" cy="100" r="62" fill="${fg}"/><path d="M52 70 Q100 100 52 130 M148 70 Q100 100 148 130" stroke="${bg}" stroke-width="8" fill="none"/>`,
    money: `<ellipse cx="100" cy="60" rx="60" ry="20" fill="${fg}"/><rect x="40" y="60" width="120" height="30" fill="${fg}"/><ellipse cx="100" cy="90" rx="60" ry="20" fill="${fg}"/><rect x="40" y="90" width="120" height="30" fill="${fg}"/><ellipse cx="100" cy="120" rx="60" ry="20" fill="${fg}"/><path d="M40 75 Q100 95 160 75" stroke="${bg}" stroke-width="5" fill="none"/>`,
    health: `<path d="M100 160 C40 115 30 80 55 62 C75 48 95 60 100 75 C105 60 125 48 145 62 C170 80 160 115 100 160 Z" fill="${fg}"/><path d="M45 105 H80 L92 85 L108 125 L120 105 H155" stroke="${bg}" stroke-width="8" fill="none"/>`,
    weather: `<circle cx="75" cy="75" r="30" fill="${fg}"/><path d="M60 150 H150 A28 28 0 0 0 150 95 A40 40 0 0 0 80 100 A28 28 0 0 0 60 150 Z" fill="${fg}"/>`,
    tech: `<rect x="55" y="55" width="90" height="90" rx="12" fill="${fg}"/><rect x="75" y="75" width="50" height="50" rx="6" fill="${bg}"/><path d="M75 40 V55 M100 40 V55 M125 40 V55 M75 145 V160 M100 145 V160 M125 145 V160 M40 75 H55 M40 100 H55 M40 125 H55 M145 75 H160 M145 100 H160 M145 125 H160" stroke="${fg}" stroke-width="8"/>`,
    general: `<circle cx="100" cy="85" r="45" fill="${fg}"/><rect x="80" y="125" width="40" height="25" rx="6" fill="${fg}"/><rect x="85" y="150" width="30" height="10" fill="${fg}"/>`,
  };
  return `${head}${body[topic]}</svg>`;
}

function loadTopicIcon(topic: CardTopic, p: CardPalette): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(topicSvg(topic, p.accent, p.onAccent))}`;
  });
}

// Share ke liye caption: title, chhota nishkarsh aur link।
export function buildCaption(answer: string, link: string): string {
  const { title, body } = splitCard(answer);
  const short = clipChars(body, 200);
  return [title, short, `— Sthamly AI से · ${link}`].filter((s) => s.length > 0).join("\n\n");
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

export async function renderAnswerCardPng(
  answer: string,
  variant: CardVariant = pickVariant(),
  footer: string = "sthamly.com",
): Promise<Blob> {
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

  const icon = await loadTopicIcon(topicOf(answer), palette);

  drawBackground(ctx, palette);
  drawVisual(ctx, palette, visualName, g.visual, icon);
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
  ctx.fillText(footer, CARD_W / 2, 1820);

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
  icon: HTMLImageElement | null,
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

  // Beech mein vishay ka icon, ek gol badge par
  ctx.globalAlpha = 1;
  ctx.fillStyle = p.onAccent;
  ctx.beginPath();
  ctx.arc(cx, cy, 150, 0, Math.PI * 2);
  ctx.fill();
  if (icon) ctx.drawImage(icon, cx - 100, cy - 100, 200, 200);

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
