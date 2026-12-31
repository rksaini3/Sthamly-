// Sthamly AI web: "उपलब्धि कार्ड" (Achievement Card) ka MVP.
// Chat ke "आपका काम तैयार है" jawab se sirf kaam ka naam aur kism padhta hai, chat ki baat nahi.
// Card tabhi banta hai jab user khud button dabaye। Kuch bhi apne aap post nahi hota।

export type CardKind = "image" | "slides" | "website" | "document" | "card";
export type CardDesign = "professional" | "celebration";

export interface CompletedItem {
  kind: CardKind;
  title: string;
}

export interface CardSpec {
  kind: CardKind;
  title: string;
  design: CardDesign;
  branding: boolean;
}

// Chat ke saar mein dikhne wale label (worker/src/routes/chat.ts ke KIND_LABEL se mel khana chahiye).
const LABEL_TO_KIND: Record<string, CardKind> = {
  तस्वीर: "image",
  स्लाइड्स: "slides",
  वेबसाइट: "website",
  दस्तावेज़: "document",
  कार्ड: "card",
};

export const HEADLINE: Record<CardKind, { hi: string; en: string }> = {
  image: { hi: "तस्वीर तैयार!", en: "Creative Work Complete!" },
  slides: { hi: "प्रेज़ेंटेशन तैयार!", en: "Presentation Ready!" },
  website: { hi: "वेबसाइट तैयार!", en: "Website Ready!" },
  document: { hi: "दस्तावेज़ तैयार!", en: "Document Created!" },
  card: { hi: "कार्ड तैयार!", en: "Card Ready!" },
};

// Sirf wahi jawab jisme "आपका काम तैयार है" ho aur jisme ✅ wali lines hon।
// Kuch bhi na mile to null, taaki button sirf sahi jawab par dikhe।
const HEADER = "आपका काम तैयार है";

export function parseCompletion(text: string): CompletedItem[] | null {
  const lines = text
    .split("\n")
    .map((l) => l.trim())
    .filter((l) => l.length > 0);
  // Live chat mein header se pehle "योजना बन गई…" wali line bhi aati hai, isliye header kahin bhi mil sakta hai।
  const start = lines.findIndex((l) => l.startsWith(HEADER));
  if (start < 0) return null;

  const items: CompletedItem[] = [];
  for (const line of lines.slice(start + 1)) {
    const m = /^✅\s*([^:]+):\s*(.+)$/.exec(line);
    if (!m) continue;
    const kind = LABEL_TO_KIND[m[1]!.trim()];
    const title = m[2]!.trim();
    if (kind && title.length > 0) items.push({ kind, title });
  }
  return items.length > 0 ? items : null;
}

// Presentation par card ka koi matlab nahi; ye kinds card se bahar hain।
const NOT_CARDABLE: CardKind[] = ["slides"];

export function cardableItems(items: CompletedItem[]): CompletedItem[] {
  return items.filter((i) => !NOT_CARDABLE.includes(i.kind));
}

export interface WrapResult {
  lines: string[];
  overflow: boolean;
}

// Shabdon ko width ke hisaab se todta hai। maxLines se zyada ho to overflow true।
export function wrapWords(
  text: string,
  maxWidth: number,
  measure: (s: string) => number,
  maxLines: number,
): WrapResult {
  const words = text.trim().split(/\s+/).filter((w) => w.length > 0);
  const lines: string[] = [];
  let cur = "";
  for (const w of words) {
    const next = cur ? `${cur} ${w}` : w;
    if (!cur || measure(next) <= maxWidth) {
      cur = next;
      continue;
    }
    lines.push(cur);
    cur = w;
    if (lines.length === maxLines) return { lines, overflow: true };
  }
  if (cur) lines.push(cur);
  if (lines.length > maxLines) return { lines: lines.slice(0, maxLines), overflow: true };
  return { lines, overflow: false };
}

// Canvas par shirshak ka font size chhota karke fit karta hai, aakhir mein ellipsis ke saath।
export function fitTitle(
  title: string,
  maxWidth: number,
  maxHeight: number,
  maxLines: number,
  setSize: (px: number) => void,
  measure: (s: string) => number,
): { size: number; lines: string[]; lineHeight: number } {
  const sizes = [96, 88, 80, 72, 64, 56, 48];
  let last = { size: sizes[sizes.length - 1]!, lines: [title.trim()], lineHeight: 0 };
  for (const size of sizes) {
    setSize(size);
    const lineHeight = Math.round(size * 1.25);
    const res = wrapWords(title, maxWidth, measure, maxLines);
    last = { size, lines: res.lines, lineHeight };
    if (!res.overflow && res.lines.length * lineHeight <= maxHeight) return last;
  }
  // Sabse chhote size par bhi nahi aaya: aakhri line mein "…" lagakar kaat do।
  const lines = [...last.lines];
  lines[lines.length - 1] = `${lines[lines.length - 1]!.replace(/\s+\S*$/, "")}…`;
  return { ...last, lines };
}

export const CARD_W = 1080;
export const CARD_H = 1920;
const FONT = `"Noto Sans Devanagari", "Segoe UI", system-ui, sans-serif`;
const BRAND_TEAL = "#0b6b62";
const BRAND_DEEP = "#0b4f49";

// Card ka saara drawing yahin। Canvas context lekar poora card bana deta hai।
export function drawCard(ctx: CanvasRenderingContext2D, spec: CardSpec): void {
  const W = CARD_W;
  const H = CARD_H;
  const celebration = spec.design === "celebration";

  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, celebration ? BRAND_TEAL : BRAND_DEEP);
  bg.addColorStop(1, celebration ? "#1f8f83" : BRAND_TEAL);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  if (celebration) {
    ctx.globalAlpha = 0.08;
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(W * 0.85, H * 0.2, 320, 0, Math.PI * 2);
    ctx.arc(W * 0.1, H * 0.8, 260, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  ctx.fillStyle = "#ffffff";
  ctx.textBaseline = "alphabetic";
  ctx.textAlign = "center";

  setFont(ctx, 700, 68);
  ctx.fillText("STHAMLY", W / 2, 180);

  // Badge
  const badge = celebration ? "SUCCESS" : "TASK COMPLETED";
  setFont(ctx, 600, 36);
  const bw = ctx.measureText(badge).width + 72;
  roundRect(ctx, W / 2 - bw / 2, 240, bw, 72, 36);
  ctx.fillStyle = "rgba(255,255,255,0.18)";
  ctx.fill();
  ctx.fillStyle = "#ffffff";
  ctx.fillText(badge, W / 2, 288);

  // Headline
  const head = celebration ? "एक और काम पूरा!" : HEADLINE[spec.kind].hi;
  setFont(ctx, 800, 96);
  ctx.fillText(head, W / 2, 520, 960);

  // Kaam ka naam (bada, beech mein)
  const maxW = 900;
  const fit = fitTitle(spec.title, maxW, 640, 4, (px) => setFont(ctx, 700, px), (s) => ctx.measureText(s).width);
  setFont(ctx, 700, fit.size);
  const blockH = fit.lines.length * fit.lineHeight;
  let y = 1000 - blockH / 2 + fit.lineHeight * 0.8;
  for (const line of fit.lines) {
    ctx.fillText(line, W / 2, y);
    y += fit.lineHeight;
  }

  // Niche ki line
  setFont(ctx, 500, 44);
  const sub = celebration ? HEADLINE[spec.kind].hi : "AI Agent की मदद से तैयार";
  ctx.globalAlpha = 0.9;
  ctx.fillText(sub, W / 2, 1460, 960);
  ctx.globalAlpha = 1;

  setFont(ctx, 700, 52);
  ctx.fillText(celebration ? "Work Smarter. Achieve More." : "AI Agents for Everyone.", W / 2, 1560, 960);

  // Branding: sirf tab jab on ho
  if (spec.branding) {
    setFont(ctx, 500, 38);
    ctx.globalAlpha = 0.85;
    ctx.fillText("Made with Sthamly AI", W / 2, 1790);
    ctx.fillText("sthamly.com", W / 2, 1850);
    ctx.globalAlpha = 1;
  }
  ctx.textAlign = "start";
}

function setFont(ctx: CanvasRenderingContext2D, weight: number, px: number): void {
  ctx.font = `${weight} ${px}px ${FONT}`;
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

// Browser mein PNG blob banata hai (1080 × 1920)।
export function renderCardPng(spec: CardSpec): Promise<Blob> {
  const canvas = document.createElement("canvas");
  canvas.width = CARD_W;
  canvas.height = CARD_H;
  const ctx = canvas.getContext("2d");
  if (!ctx) return Promise.reject(new Error("canvas_unavailable"));
  drawCard(ctx, spec);
  return new Promise((resolve, reject) => {
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("png_failed"))), "image/png");
  });
}
