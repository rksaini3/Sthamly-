// Sthamly web: Final Verdict ka share card. Canvas se PNG banta hai (koi bhari library nahi).
// Share: phone par seedha share sheet (Instagram/WhatsApp), warna image download.

export function wrapLines(measure: (s: string) => number, text: string, maxWidth: number): string[] {
  const out: string[] = [];
  for (const para of text.split("\n")) {
    if (para.trim() === "") {
      out.push("");
      continue;
    }
    let line = "";
    for (const word of para.split(/\s+/)) {
      const tryLine = line ? `${line} ${word}` : word;
      if (measure(tryLine) <= maxWidth) {
        line = tryLine;
        continue;
      }
      if (line) out.push(line);
      // Bahut lamba shabd: akshar-akshar tod kar.
      let chunk = "";
      for (const ch of Array.from(word)) {
        if (measure(chunk + ch) > maxWidth && chunk) {
          out.push(chunk);
          chunk = ch;
        } else {
          chunk += ch;
        }
      }
      line = chunk;
    }
    if (line) out.push(line);
  }
  return out;
}

export interface CardInput {
  topic: string;
  verdict: string;
  agents: string[];
  // App ka pata (jaise sthamly.app): Story/WhatsApp par dekhne wala seedha app khol sake.
  footer?: string;
}

const FONT = "'Noto Sans Devanagari', 'Noto Sans', system-ui, sans-serif";
// Instagram Story / WhatsApp Status ka 9:16 aakar.
const CARD_W = 1080;
const CARD_H = 1920;
const CARD_PAD = 80;
const MAX_VERDICT_LINES = 16;

export async function drawVerdictCard(input: CardInput): Promise<Blob | null> {
  const canvas = document.createElement("canvas");
  canvas.width = CARD_W;
  canvas.height = CARD_H;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  const inner = CARD_W - CARD_PAD * 2;
  ctx.font = `500 46px ${FONT}`;
  const measure = (t: string) => ctx.measureText(t).width;
  const topicLines = wrapLines(measure, input.topic, inner).slice(0, 5);
  ctx.font = `500 44px ${FONT}`;
  let verdictLines = wrapLines(measure, input.verdict, inner);
  if (verdictLines.length > MAX_VERDICT_LINES) {
    verdictLines = verdictLines.slice(0, MAX_VERDICT_LINES);
    verdictLines[MAX_VERDICT_LINES - 1] = `${verdictLines[MAX_VERDICT_LINES - 1]}…`;
  }

  // Do solid patti wala background (bina library ke).
  ctx.fillStyle = "#0f172a";
  ctx.fillRect(0, 0, CARD_W, CARD_H);
  ctx.fillStyle = "#1e293b";
  ctx.fillRect(0, CARD_H * 0.62, CARD_W, CARD_H * 0.38);

  ctx.textBaseline = "top";
  let y = 260;
  ctx.fillStyle = "#4ade80";
  ctx.font = `700 40px ${FONT}`;
  ctx.fillText("Sthamly · डिसीजन रूम", CARD_PAD, y);
  y += 110;
  ctx.fillStyle = "#94a3b8";
  ctx.font = `600 38px ${FONT}`;
  ctx.fillText("सवाल", CARD_PAD, y);
  y += 60;
  ctx.fillStyle = "#f8fafc";
  ctx.font = `500 46px ${FONT}`;
  for (const l of topicLines) {
    ctx.fillText(l, CARD_PAD, y);
    y += 62;
  }
  y += 90;
  ctx.fillStyle = "#4ade80";
  ctx.font = `700 40px ${FONT}`;
  ctx.fillText("अंतिम निष्कर्ष", CARD_PAD, y);
  y += 70;
  ctx.fillStyle = "#e2e8f0";
  ctx.font = `500 44px ${FONT}`;
  for (const l of verdictLines) {
    ctx.fillText(l, CARD_PAD, y);
    y += 60;
  }

  ctx.fillStyle = "#94a3b8";
  ctx.font = `500 34px ${FONT}`;
  ctx.fillText(input.agents.join(" · ").slice(0, 80), CARD_PAD, CARD_H - 260);
  if (input.footer) {
    ctx.fillStyle = "#4ade80";
    ctx.font = `700 40px ${FONT}`;
    ctx.fillText(input.footer, CARD_PAD, CARD_H - 170);
  }
  return new Promise((resolve) => canvas.toBlob((b) => resolve(b), "image/png"));
}

// true = share sheet / download ho gaya. false = kuch nahi ho paya (caller text copy kare).
export async function shareVerdictCard(blob: Blob, text: string): Promise<boolean> {
  const file = new File([blob], "sthamly-nishkarsh.png", { type: "image/png" });
  try {
    if (navigator.canShare?.({ files: [file] })) {
      await navigator.share({ files: [file], text });
      return true;
    }
  } catch (err) {
    if (err instanceof DOMException && err.name === "AbortError") return true; // user ne khud band kiya
  }
  try {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = file.name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
    return true;
  } catch {
    return false;
  }
}
