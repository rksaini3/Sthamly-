// Sthamly AI web: free plan ki tasveer par "Sthamly" ka watermark (download aur share dono par).
// Sab kuch device par canvas se hota hai. Tasveer kahin upload nahi hoti.

import { loadImage } from "./imageIO";

const MARK_TEXT = "Sthamly";

// Tasveer ke upar halka watermark (neeche-daaye kone mein). Optional: safed background bhi.
export async function watermarkBlob(src: string, opts: { white?: boolean } = {}): Promise<Blob> {
  const img = await loadImage(src);
  const width = img.naturalWidth;
  const height = img.naturalHeight;
  if (width === 0 || height === 0) throw new Error("empty image");

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;

  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("canvas unavailable");

  if (opts.white) {
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, width, height);
  }
  ctx.drawImage(img, 0, 0, width, height);

  // Font tasveer ke hisaab se: chhoti tasveer par bhi padhne layak.
  const fontSize = Math.max(14, Math.round(Math.min(width, height) * 0.045));
  const pad = Math.round(fontSize * 0.6);
  ctx.font = `600 ${fontSize}px system-ui, -apple-system, Segoe UI, sans-serif`;
  ctx.textBaseline = "bottom";
  ctx.textAlign = "right";
  const textW = ctx.measureText(MARK_TEXT).width;
  const x = width - pad;
  const y = height - pad;

  ctx.fillStyle = "rgba(0, 0, 0, 0.35)";
  ctx.fillRect(x - textW - pad * 0.5, y - fontSize - pad * 0.3, textW + pad, fontSize + pad * 0.6);
  ctx.fillStyle = "rgba(255, 255, 255, 0.92)";
  ctx.fillText(MARK_TEXT, x, y);

  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error("encode failed"))),
      "image/png",
    );
  });
}
