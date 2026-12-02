// Sthamly AI web: tasveer viewer ke andar Crop (aspect ratio) aur Markup (draw). Sab device par hota hai.
// Crop: 1:1, 3:4, 9:16, 4:3, 16:9 mein center crop, aur lambi taraf 1080px tak ka output.
// Markup: rang chuniye, upar draw kijiye, undo kijiye. Save par tasveer + drawing ek nayi PNG ban jaati hai.

import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { loadImage } from "../lib/imageIO";
import {
  ASPECT_RATIOS,
  canvasToBlob,
  cropToCanvas,
  drawStrokes,
  fitSize,
  type AspectRatio,
  type Stroke,
} from "../lib/imageEdit";
import "./ImageEditor.css";

export type EditMode = "crop" | "markup";

interface ImageEditorProps {
  src: string;
  alt: string;
  mode: EditMode;
  onNote: (note: string | null) => void;
}

const MARKUP_COLORS = ["#ff3b30", "#ffcc00", "#0a84ff", "#34c759", "#ffffff", "#000000"] as const;

function saveBlob(blob: Blob, name: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

async function shareBlob(blob: Blob, name: string, text: string): Promise<boolean> {
  const file = new File([blob], name, { type: blob.type || "image/png" });
  const nav = navigator as Navigator & { canShare?: (data: { files: File[] }) => boolean };
  if (typeof navigator.share !== "function") return false;
  if (nav.canShare?.({ files: [file] })) {
    await navigator.share({ files: [file], title: "Sthamly", text });
    return true;
  }
  return false;
}

export function ImageEditor({ src, alt, mode, onNote }: ImageEditorProps) {
  const [natural, setNatural] = useState<{ w: number; h: number } | null>(null);
  const [img, setImg] = useState<HTMLImageElement | null>(null);
  const [ratio, setRatio] = useState<AspectRatio>(ASPECT_RATIOS[0] as AspectRatio);
  const cropHostRef = useRef<HTMLDivElement | null>(null);
  const cropCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const [color, setColor] = useState<string>(MARKUP_COLORS[0]);
  const [strokes, setStrokes] = useState<Stroke[]>([]);
  const drawCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawing = useRef<Stroke | null>(null);

  // Tasveer ek hi baar load karna.
  useEffect(() => {
    let alive = true;
    loadImage(src)
      .then((el) => {
        if (!alive) return;
        setImg(el);
        setNatural({ w: el.naturalWidth, h: el.naturalHeight });
      })
      .catch(() => onNote("तस्वीर खुल नहीं पाई। दोबारा कोशिश करें।"));
    return () => {
      alive = false;
    };
    // onNote ko dependency mein nahi rakhte: wo har render par naya ho sakta hai.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [src]);

  // Crop ka preview: ratio badalne par dobara banana.
  useEffect(() => {
    if (mode !== "crop" || img === null || natural === null) return;
    const canvas = cropToCanvas(img, natural.w, natural.h, ratio, 900);
    canvas.className = "ie-crop-canvas";
    cropCanvasRef.current = canvas;
    const host = cropHostRef.current;
    if (host) host.replaceChildren(canvas);
  }, [mode, img, natural, ratio]);

  // Markup: strokes badalne par canvas dobara banana (tasveer + drawing).
  useEffect(() => {
    if (mode !== "markup" || img === null || natural === null) return;
    const canvas = drawCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, natural.w, natural.h);
    drawStrokes(ctx, strokes, natural.w, natural.h);
  }, [mode, img, natural, strokes]);

  function pointFrom(e: ReactPointerEvent<HTMLCanvasElement>): { x: number; y: number } {
    const rect = e.currentTarget.getBoundingClientRect();
    return {
      x: Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width)),
      y: Math.min(1, Math.max(0, (e.clientY - rect.top) / rect.height)),
    };
  }

  function onDown(e: ReactPointerEvent<HTMLCanvasElement>): void {
    e.currentTarget.setPointerCapture(e.pointerId);
    const stroke: Stroke = { color, width: 0.012, points: [pointFrom(e)] };
    drawing.current = stroke;
    setStrokes((prev) => [...prev, stroke]);
  }

  function onMove(e: ReactPointerEvent<HTMLCanvasElement>): void {
    const current = drawing.current;
    if (!current) return;
    current.points.push(pointFrom(e));
    setStrokes((prev) => [...prev.slice(0, -1), { ...current, points: [...current.points] }]);
  }

  function onUp(): void {
    drawing.current = null;
  }

  async function save(): Promise<void> {
    try {
      let canvas: HTMLCanvasElement | null = null;
      let name = "sthamly-edit.png";
      if (mode === "crop") {
        canvas = cropCanvasRef.current;
        name = `sthamly-${ratio.id.replace(":", "x")}.png`;
      } else if (img !== null && natural !== null) {
        const out = fitSize(natural.w, natural.h, 1600);
        canvas = document.createElement("canvas");
        canvas.width = out.width;
        canvas.height = out.height;
        const ctx = canvas.getContext("2d");
        if (!ctx) throw new Error("canvas unavailable");
        ctx.drawImage(img, 0, 0, out.width, out.height);
        drawStrokes(ctx, strokes, out.width, out.height);
        name = "sthamly-markup.png";
      }
      if (canvas === null) throw new Error("nothing to save");
      const blob = await canvasToBlob(canvas);
      saveBlob(blob, name);
      onNote("तस्वीर सेव हो गई।");
    } catch {
      onNote("तस्वीर सेव नहीं हो पाई। दोबारा कोशिश करें।");
    }
  }

  async function share(): Promise<void> {
    try {
      let canvas: HTMLCanvasElement | null = null;
      if (mode === "crop") {
        canvas = cropCanvasRef.current;
      } else if (img !== null && natural !== null) {
        const out = fitSize(natural.w, natural.h, 1600);
        canvas = document.createElement("canvas");
        canvas.width = out.width;
        canvas.height = out.height;
        const ctx = canvas.getContext("2d");
        if (!ctx) throw new Error("canvas unavailable");
        ctx.drawImage(img, 0, 0, out.width, out.height);
        drawStrokes(ctx, strokes, out.width, out.height);
      }
      if (canvas === null) throw new Error("nothing to share");
      const blob = await canvasToBlob(canvas);
      const shared = await shareBlob(blob, "sthamly-edit.png", alt);
      if (!shared) onNote("इस browser में शेयर सुविधा नहीं है। सेव करके भेजें।");
    } catch {
      // User ne share band kiya: kuch nahi.
    }
  }

  function undo(): void {
    setStrokes((prev) => prev.slice(0, -1));
  }

  if (natural === null) {
    return <p className="ie-loading">तस्वीर लोड हो रही है…</p>;
  }

  return (
    <div className="ie-root">
      {mode === "crop" ? (
        <>
          <div className="ie-stage" ref={cropHostRef} />
          <div className="ie-ratios" role="radiogroup" aria-label="साइज़ चुनें">
            {ASPECT_RATIOS.map((r) => (
              <button
                key={r.id}
                type="button"
                role="radio"
                aria-checked={ratio.id === r.id}
                className="ie-chip"
                onClick={() => setRatio(r)}
              >
                {r.label}
              </button>
            ))}
          </div>
          <p className="ie-hint">{ratio.hint}</p>
        </>
      ) : (
        <>
          <div className="ie-stage">
            <div className="ie-markup-wrap">
              <img className="ie-markup-img" src={src} alt={alt} draggable={false} />
              <canvas
                ref={drawCanvasRef}
                className="ie-markup-canvas"
                width={natural.w}
                height={natural.h}
                onPointerDown={onDown}
                onPointerMove={onMove}
                onPointerUp={onUp}
                onPointerCancel={onUp}
                aria-label="यहाँ उँगली से लिखें या बनाएँ"
              />
            </div>
          </div>
          <div className="ie-tools">
            <div className="ie-colors" role="radiogroup" aria-label="रंग">
              {MARKUP_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  role="radio"
                  aria-checked={color === c}
                  aria-label={`रंग ${c}`}
                  className="ie-swatch"
                  style={{ background: c }}
                  onClick={() => setColor(c)}
                />
              ))}
            </div>
            <button type="button" className="ie-chip" onClick={undo} disabled={strokes.length === 0}>
              वापस (undo)
            </button>
          </div>
        </>
      )}

      <div className="ie-actions">
        <button type="button" className="ie-action" onClick={() => void save()}>
          सेव करें
        </button>
        <button type="button" className="ie-action ie-action-ghost" onClick={() => void share()}>
          शेयर
        </button>
      </div>
    </div>
  );
}
