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
}

const FONT = "'Noto Sans Devanagari', 'Noto Sans', system-ui, sans-serif";

export async function drawVerdictCard(input: CardInput): Promise<Blob | null> {
  const W = 1080;
  const PAD = 64;
  const canvas = document.createElement("canvas");
  const probe = canvas.getContext("2d");
  if (!probe) return null;
  probe.font = `500 38px ${FONT}`;
  const inner = W - PAD * 2;
  const topicLines = wrapLines((s) => probe.measureText(s).width, input.topic, inner);
  const verdictLines = wrapLines((s) => probe.measureText(s).width, input.verdict, inner);
  const LH = 56;
  const H = PAD + 70 + topicLines.length * LH + 40 + 56 + verdictLines.length * LH + 40 + 60 + PAD;
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  ctx.fillStyle = "#0f172a";
  ctx.fillRect(0, 0, W, H);
  ctx.textBaseline = "top";
  let y = PAD;
  ctx.fillStyle = "#4ade80";
  ctx.font = `700 34px ${FONT}`;
  ctx.fillText("Sthamly · एजेंट रूम", PAD, y);
  y += 70;
  ctx.fillStyle = "#f8fafc";
  ctx.font = `700 40px ${FONT}`;
  for (const l of topicLines) {
    ctx.fillText(l, PAD, y);
    y += LH;
  }
  y += 40;
  ctx.fillStyle = "#4ade80";
  ctx.font = `700 34px ${FONT}`;
  ctx.fillText("निष्कर्ष", PAD, y);
  y += 56;
  ctx.fillStyle = "#e2e8f0";
  ctx.font = `500 38px ${FONT}`;
  for (const l of verdictLines) {
    ctx.fillText(l, PAD, y);
    y += LH;
  }
  y += 40;
  ctx.fillStyle = "#94a3b8";
  ctx.font = `500 30px ${FONT}`;
  ctx.fillText(input.agents.join(" · "), PAD, y);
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
