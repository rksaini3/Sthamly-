// Sthamly AI web: tasveer ko viewer mein crop (aspect ratio) aur markup (draw) karne ke helper.
// Sab kuch device par canvas se hota hai. Tasveer kahin upload nahi hoti, koi AI call nahi.

export interface AspectRatio {
  id: string;
  label: string;
  hint: string;
  w: number;
  h: number;
}

// Sthamly ke liye: chhote dukandar ki sabse kaam ki sizes, har ek ka chhota matlab.
export const ASPECT_RATIOS: readonly AspectRatio[] = [
  { id: "1:1", label: "वर्ग 1:1", hint: "Instagram पोस्ट और कैटलॉग", w: 1, h: 1 },
  { id: "3:4", label: "पोर्ट्रेट 3:4", hint: "Instagram फ़ीड और लिस्टिंग", w: 3, h: 4 },
  { id: "9:16", label: "स्टोरी 9:16", hint: "Status, Story और Reels", w: 9, h: 16 },
  { id: "4:3", label: "लैंडस्केप 4:3", hint: "Facebook और प्रोडक्ट कार्ड", w: 4, h: 3 },
  { id: "16:9", label: "वाइडस्क्रीन 16:9", hint: "YouTube और बड़ा बैनर", w: 16, h: 9 },
];

export interface CropRect {
  sx: number;
  sy: number;
  sw: number;
  sh: number;
}

// Tasveer ke beech se sabse bada rect jo diye gaye ratio mein fit ho (center crop).
export function centerCropRect(srcW: number, srcH: number, ratioW: number, ratioH: number): CropRect {
  const target = ratioW / ratioH;
  const current = srcW / srcH;
  let sw = srcW;
  let sh = srcH;
  if (current > target) {
    sw = Math.round(srcH * target);
  } else {
    sh = Math.round(srcW / target);
  }
  return {
    sx: Math.round((srcW - sw) / 2),
    sy: Math.round((srcH - sh) / 2),
    sw,
    sh,
  };
}

// Output ka size: lambi taraf maxSide se zyada na ho, taaki phone par bhaari file na bane.
export function fitSize(w: number, h: number, maxSide: number): { width: number; height: number } {
  const longest = Math.max(w, h);
  if (longest <= maxSide) return { width: w, height: h };
  const scale = maxSide / longest;
  return { width: Math.round(w * scale), height: Math.round(h * scale) };
}

export function cropToCanvas(
  img: CanvasImageSource,
  srcW: number,
  srcH: number,
  ratio: AspectRatio,
  maxSide = 1080,
): HTMLCanvasElement {
  const rect = centerCropRect(srcW, srcH, ratio.w, ratio.h);
  const out = fitSize(rect.sw, rect.sh, maxSide);
  const canvas = document.createElement("canvas");
  canvas.width = out.width;
  canvas.height = out.height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("canvas unavailable");
  ctx.drawImage(img, rect.sx, rect.sy, rect.sw, rect.sh, 0, 0, out.width, out.height);
  return canvas;
}

// Markup ka ek stroke. Points 0..1 mein hain (tasveer ke hisaab se), taaki kisi bhi size par sahi dikhe.
export interface Stroke {
  color: string;
  width: number; // tasveer ki chaudai ka anupaat (0..1)
  points: { x: number; y: number }[];
}

export function drawStrokes(ctx: CanvasRenderingContext2D, strokes: readonly Stroke[], w: number, h: number): void {
  for (const s of strokes) {
    if (s.points.length === 0) continue;
    ctx.strokeStyle = s.color;
    ctx.fillStyle = s.color;
    ctx.lineWidth = Math.max(2, s.width * w);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    const first = s.points[0];
    if (s.points.length === 1 && first) {
      ctx.beginPath();
      ctx.arc(first.x * w, first.y * h, ctx.lineWidth / 2, 0, Math.PI * 2);
      ctx.fill();
      continue;
    }
    ctx.beginPath();
    s.points.forEach((p, i) => {
      if (i === 0) ctx.moveTo(p.x * w, p.y * h);
      else ctx.lineTo(p.x * w, p.y * h);
    });
    ctx.stroke();
  }
}

export function canvasToBlob(canvas: HTMLCanvasElement, type = "image/png"): Promise<Blob> {
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("encode failed"))), type);
  });
}
