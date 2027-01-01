// Sthamly AI web: jawab ka share card (1080 × 1920 PNG). Neeche ke "शेयर" se banta hai, user ke tap par।
// Alag-alag templates (dhaanche), rang, visual aur vishay ka icon। Template ka chunav random ya AI (server) se।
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
const BIG_TITLE_SIZES = [120, 104, 96, 88, 80];
const BODY_SIZES = [52, 48, 44, 40, 36];
const TITLE_MAX_CHARS = 90;
const BODY_MAX_CHARS = 320;
const FONT = `"Noto Sans Devanagari", "Segoe UI", system-ui, sans-serif`;

export interface AnswerLayout {
  size: number;
  lines: string[];
}

// Font size aur lines tay karta hai। measure(size, text) = us size par text ki chaudai।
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

// Lambi line ko poore shabd par kaatta hai, beech shabd mein nahi, aur aakhir mein "…" lagata hai।
function clipChars(s: string, max: number): string {
  const chars = Array.from(s);
  if (chars.length <= max) return s;
  let cut = chars.slice(0, max).join("");
  const lastSpace = cut.lastIndexOf(" ");
  if (lastSpace > 0) cut = cut.slice(0, lastSpace);
  cut = cut.replace(/[\s,;:\-–—।.]+$/u, "");
  return `${cut}…`;
}

// Jawab mein pehla bada number (stat template ke liye)।
export function firstNumber(answer: string): string | null {
  const m = answer.match(/\d[\d,.]*\s?(%|करोड़|लाख|हज़ार|हजार)?/);
  return m ? m[0].trim() : null;
}

// ---- Rang (palette) ----

export interface CardPalette {
  name: string;
  top: string; // background gradient, upar
  bottom: string; // background gradient, neeche
  accent: string; // visual, badge, band ka rang
  onAccent: string; // accent par likha text
  panel: string; // safed (ya rang ka) panel
  ink: string; // panel ke andar ka text
  light: string; // background par likha text
}

export const PALETTES: readonly CardPalette[] = [
  { name: "teal", top: "#0b4f49", bottom: "#0b6b62", accent: "#f5c542", onAccent: "#14161a", panel: "#ffffff", ink: "#14161a", light: "#ffffff" },
  { name: "sunset", top: "#7a1f3d", bottom: "#e4572e", accent: "#ffd166", onAccent: "#2b1020", panel: "#fff8f0", ink: "#2b1020", light: "#fff8f0" },
  { name: "midnight", top: "#141e46", bottom: "#2c3e8f", accent: "#ff6b9a", onAccent: "#ffffff", panel: "#f4f6ff", ink: "#141e46", light: "#f4f6ff" },
  { name: "saffron", top: "#9a3412", bottom: "#f59e0b", accent: "#111827", onAccent: "#fffbeb", panel: "#fffbeb", ink: "#1f2937", light: "#ffffff" },
  { name: "forest", top: "#14532d", bottom: "#4d7c0f", accent: "#fde047", onAccent: "#1a2e05", panel: "#f7fee7", ink: "#1a2e05", light: "#f7fee7" },
  { name: "noir", top: "#0f0f10", bottom: "#2b2b30", accent: "#00e5ff", onAccent: "#0f0f10", panel: "#1c1c21", ink: "#f5f5f5", light: "#f5f5f5" },
];

// ---- Templates (dhaanche): har ek ka apna layout ----
// hero: upar visual, neeche title aur nishkarsh (bina box)
// panel: upar visual, neeche safed box mein title aur nishkarsh
// poster: bina visual, bada title, beech mein icon badge
// stat: jawab ka pehla number bahut bada, neeche title
// checklist: safed card, mukhya baaton par ✓ ke saath
// split: baayein rang ka column (title + icon), daayein nishkarsh
// quote: bada quote mark, title aur nishkarsh
// breaking: upar rang ki patti (label), neeche bada title
export const TEMPLATE_IDS = ["hero", "panel", "poster", "stat", "checklist", "split", "quote", "breaking"] as const;
export type CardLayout = (typeof TEMPLATE_IDS)[number];
export const LAYOUTS: readonly CardLayout[] = TEMPLATE_IDS;

// Visual ka andaaz (hero/panel mein upar ka pattern): rings, bars, waves, tiles।
export type CardVisual = "rings" | "bars" | "waves" | "tiles";
export const VISUALS: readonly CardVisual[] = ["rings", "bars", "waves", "tiles"];

// AI ke suzav (template aur palette ke naam) ko variant mein badalta hai। Naam galat ho to purana rahta hai।
export function variantFromStyle(style: { template: string; palette: string }, base: CardVariant): CardVariant {
  const palette = PALETTES.findIndex((p) => p.name === style.palette);
  const layout = (LAYOUTS as readonly string[]).indexOf(style.template);
  return {
    palette: palette >= 0 ? palette : base.palette,
    layout: layout >= 0 ? layout : base.layout,
    visual: base.visual,
  };
}

// Vishay: icon ke liye
export type CardTopic = "film" | "sport" | "money" | "health" | "weather" | "tech" | "general";

export interface CardVariant {
  palette: number;
  layout: number;
  visual: number;
}

// Random rang, template aur visual chunta hai। rand test mein badla ja sakta hai।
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

// ---- Vishay ka icon (SVG, bina AI, bina kharche ke) ----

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

// ---- Render ----

// Sthamly ka logo (public/brand-logo.png). Load na ho to card logo ke bina banta hai.
function loadLogo(): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = "/brand-logo.png";
  });
}

export interface RenderOptions {
  footer?: string; // neeche ka link
  hook?: string; // AI ki chhoti line (breaking aur quote templates mein)
}

export async function renderAnswerCardPng(
  answer: string,
  variant: CardVariant = pickVariant(),
  opts: RenderOptions = {},
): Promise<Blob> {
  const footer = opts.footer ?? "sthamly.com";
  const logo = await loadLogo();
  const canvas = document.createElement("canvas");
  canvas.width = CARD_W;
  canvas.height = CARD_H;
  const ctx = canvas.getContext("2d");
  if (!ctx) return Promise.reject(new Error("canvas_unavailable"));

  const palette = PALETTES[variant.palette] ?? PALETTES[0]!;
  const template = LAYOUTS[variant.layout] ?? LAYOUTS[0]!;
  const visual = VISUALS[variant.visual] ?? VISUALS[0]!;
  const topic = topicOf(answer);
  const { title, body } = splitCard(answer);
  const icon = await loadTopicIcon(topic, palette);

  const measureWith = (weight: number) => (size: number, s: string) => {
    ctx.font = `${weight} ${size}px ${FONT}`;
    return ctx.measureText(s).width;
  };
  const fitTitle = (w: number, h: number, sizes: readonly number[] = TITLE_SIZES) =>
    answerLayout(title, measureWith(700), w, h, sizes);
  const fitBody = (w: number, h: number) => answerLayout(body, measureWith(500), w, h, BODY_SIZES);

  drawBackground(ctx, palette);

  switch (template) {
    case "hero":
      drawVisualBox(ctx, palette, visual, { x: 60, y: 60, w: CARD_W - 120, h: 700, r: 40 }, icon);
      drawBrandRow(ctx, logo, 90, 790, palette.light);
      drawLines(ctx, fitTitle(900, 340), { x: 90, y: 940 }, palette.light);
      drawLines(ctx, fitBody(900, 420), { x: 90, y: 1300 }, palette.light);
      break;
    case "panel":
      drawVisualBox(ctx, palette, visual, { x: 60, y: 60, w: CARD_W - 120, h: 700, r: 40 }, icon);
      drawBrandRow(ctx, logo, 90, 790, palette.light);
      fillRound(ctx, palette.panel, 60, 920, CARD_W - 120, 820, 32);
      drawLines(ctx, fitTitle(860, 330), { x: 110, y: 960 }, palette.ink);
      drawLines(ctx, fitBody(860, 460), { x: 110, y: 1320 }, palette.ink);
      break;
    case "poster": {
      drawBrandRow(ctx, logo, 90, 60, palette.light);
      drawBadge(ctx, palette, icon, CARD_W / 2, 430, 130);
      drawLines(ctx, fitTitle(900, 620, BIG_TITLE_SIZES), { x: 90, y: 640 }, palette.light);
      drawLines(ctx, fitBody(900, 400), { x: 90, y: 1320 }, palette.light);
      break;
    }
    case "stat": {
      drawBrandRow(ctx, logo, 90, 60, palette.light);
      const num = firstNumber(answer);
      ctx.textAlign = "center";
      ctx.fillStyle = palette.accent;
      if (num) {
        ctx.font = `700 ${num.length > 6 ? 200 : 280}px ${FONT}`;
        ctx.fillText(num, CARD_W / 2, 680);
      } else {
        drawBadge(ctx, palette, icon, CARD_W / 2, 560, 170);
      }
      drawLines(ctx, fitTitle(900, 300, TITLE_SIZES), { x: 90, y: 860 }, palette.light);
      drawLines(ctx, fitBody(900, 420), { x: 90, y: 1240 }, palette.light);
      break;
    }
    case "checklist": {
      fillRound(ctx, palette.panel, 60, 160, CARD_W - 120, 1540, 40);
      drawBrandRow(ctx, logo, 90, 40, palette.light);
      drawLines(ctx, fitTitle(860, 300), { x: 110, y: 200 }, palette.ink);
      const points = checklistPoints(body);
      let y = 560;
      for (const pt of points) {
        ctx.fillStyle = palette.accent;
        ctx.beginPath();
        ctx.arc(150, y + 10, 26, 0, Math.PI * 2);
        ctx.fill();
        drawLines(ctx, answerLayout(pt, measureWith(500), 760, 180, [42, 38, 34]), { x: 200, y }, palette.ink);
        y += 220;
      }
      break;
    }
    case "split": {
      ctx.fillStyle = palette.accent;
      ctx.fillRect(0, 0, 420, CARD_H);
      drawBadge(ctx, palette, icon, 210, 330, 110);
      drawLines(ctx, answerLayout(title, measureWith(700), 340, 760, [56, 48, 44, 40]), { x: 40, y: 600 }, palette.onAccent);
      drawLines(ctx, fitBody(520, 1500), { x: 480, y: 240 }, palette.light);
      break;
    }
    case "quote": {
      drawBrandRow(ctx, logo, 90, 60, palette.light);
      ctx.textAlign = "left";
      ctx.fillStyle = palette.accent;
      ctx.font = `700 320px ${FONT}`;
      ctx.fillText("\u201C", 80, 470);
      drawLines(ctx, fitTitle(900, 460), { x: 90, y: 560 }, palette.light);
      drawLines(ctx, fitBody(900, 560), { x: 90, y: 1120 }, palette.light);
      break;
    }
    case "breaking": {
      ctx.fillStyle = palette.accent;
      ctx.fillRect(0, 0, CARD_W, 300);
      ctx.textAlign = "left";
      ctx.fillStyle = palette.onAccent;
      ctx.font = `700 72px ${FONT}`;
      const label = opts.hook && opts.hook.trim().length > 0 ? clipChars(opts.hook.trim(), 40) : "सारांश";
      ctx.fillText(label, 90, 190);
      drawBrandRow(ctx, logo, 90, 380, palette.light);
      drawLines(ctx, fitTitle(900, 520, BIG_TITLE_SIZES), { x: 90, y: 520 }, palette.light);
      drawLines(ctx, fitBody(900, 620), { x: 90, y: 1140 }, palette.light);
      break;
    }
  }

  ctx.textAlign = "center";
  ctx.fillStyle = palette.light;
  ctx.font = `500 36px ${FONT}`;
  ctx.fillText(footer, CARD_W / 2, 1820);

  return new Promise((resolve, reject) => {
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("png_failed"))), "image/png");
  });
}

// Checklist ke liye: body ko mukhya baaton mein todna (•, । ya nayi line se)।
export function checklistPoints(body: string): string[] {
  const parts = body
    .split(/•|\n|(?<=।)/)
    .map((s) => s.replace(/^[\s•-]+/, "").trim())
    .filter((s) => s.length > 3);
  const picked = parts.slice(0, 5).map((s) => clipChars(s, 90));
  return picked.length > 0 ? picked : [clipChars(body, 90)].filter((s) => s.length > 0);
}

function drawBackground(ctx: CanvasRenderingContext2D, p: CardPalette): void {
  const bg = ctx.createLinearGradient(0, 0, 0, CARD_H);
  bg.addColorStop(0, p.top);
  bg.addColorStop(1, p.bottom);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, CARD_W, CARD_H);
}

function fillRound(ctx: CanvasRenderingContext2D, color: string, x: number, y: number, w: number, h: number, r: number): void {
  ctx.fillStyle = color;
  roundRect(ctx, x, y, w, h, r);
  ctx.fill();
}

// Gol badge par icon (visual ke bina templates ke liye)।
function drawBadge(ctx: CanvasRenderingContext2D, p: CardPalette, icon: HTMLImageElement | null, cx: number, cy: number, r: number): void {
  ctx.fillStyle = p.onAccent;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();
  if (icon) {
    const s = r * 1.3;
    ctx.drawImage(icon, cx - s / 2, cy - s / 2, s, s);
  }
}

// Upar ka visual: rang ka box, andar pattern, beech mein icon badge।
function drawVisualBox(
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
  ctx.globalAlpha = 1;
  drawBadge(ctx, p, icon, cx, cy, 150);
  ctx.restore();
}

// Chhota logo aur brand ka naam। y = logo ka upar wala kinara।
function drawBrandRow(ctx: CanvasRenderingContext2D, logo: HTMLImageElement | null, x: number, y: number, color: string): void {
  if (logo) ctx.drawImage(logo, x, y, 90, 90);
  ctx.textAlign = "left";
  ctx.font = `700 52px ${FONT}`;
  ctx.fillStyle = color;
  ctx.fillText("Sthamly", x + 110, y + 66);
}

function drawLines(ctx: CanvasRenderingContext2D, lay: AnswerLayout, at: { x: number; y: number }, color: string): void {
  ctx.textAlign = "left";
  ctx.fillStyle = color;
  ctx.font = `500 ${lay.size}px ${FONT}`;
  const lineH = Math.round(lay.size * 1.5);
  let y = at.y + lay.size;
  for (const line of lay.lines) {
    ctx.fillText(line, at.x, y);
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
