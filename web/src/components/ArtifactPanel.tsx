// Sthamly AI web: artifact ka full-screen panel (Claude ke artifact jaisa). Chat mein sirf ek card rehta hai;
// download, share aur code yahan, ek hi jagah par. Chat ke bubble mein buttons nahi.
import { cloneElement, isValidElement, useEffect, useRef, useState, type CSSProperties, type ReactElement, type ReactNode } from "react";
import { downloadOptionsFor, downloadHtmlFile, downloadPng, downloadPptx, printAsPdf, saveBlob, safeFileName, type DownloadOption } from "./ArtifactDownloads";
import { splitHtmlFiles, zipBlob } from "../lib/artifactFiles";
import "./ArtifactPanel.css";

interface Props {
  title: string;
  code: string;
  showCode: boolean;
  onToggleCode: () => void;
  onShare: () => void;
  onClose: () => void;
  children: ReactNode;
}

// Icons: SVG hain taaki har phone par dikhen (text glyph kai fonts mein blank aata tha).
const ICON_PROPS = {
  width: 20,
  height: 20,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  "aria-hidden": true,
  focusable: false,
  style: { display: "block" },
};

export function CloseIcon() {
  return (
    <svg {...ICON_PROPS}>
      <path d="M6 6l12 12M18 6L6 18" />
    </svg>
  );
}

export function ShareIcon() {
  return (
    <svg {...ICON_PROPS}>
      <path d="M12 3v12" />
      <path d="M7 8l5-5 5 5" />
      <path d="M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6" />
    </svg>
  );
}

export function DownloadIcon() {
  return (
    <svg {...ICON_PROPS}>
      <path d="M12 4v11" />
      <path d="M7 10l5 5 5-5" />
      <path d="M5 20h14" />
    </svg>
  );
}

// Page isi chaudai par banta hai (desktop jaisi), phir phone par fit hota hai. Zoom +/- se badlta hai.
const LAYOUT_W = 1000;
const ZOOM_MIN = 0.5;
const ZOOM_MAX = 3;
const ZOOM_STEP = 0.25;

export function ArtifactPanel({ title, code, showCode, onToggleCode, onShare, onClose, children }: Props) {
  const [sheet, setSheet] = useState(false);
  const [zoom, setZoom] = useState(1);
  const bodyRef = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState({ w: 0, h: 0 });
  useEffect(() => {
    const el = bodyRef.current;
    if (!el) return;
    const measure = () => setBox({ w: el.clientWidth, h: el.clientHeight });
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const fit = box.w > 0 ? box.w / LAYOUT_W : 1;
  const scale = fit * zoom;
  const layoutH = box.h > 0 ? box.h / scale : 600;
  const framed = (() => {
    if (!isValidElement(children)) return children;
    const style: CSSProperties = {
      position: "absolute",
      left: 0,
      top: 0,
      width: LAYOUT_W,
      height: layoutH,
      border: 0,
      transform: `scale(${scale})`,
      transformOrigin: "0 0",
    };
    return cloneElement(children as ReactElement<{ style?: CSSProperties }>, { style });
  })();
  const [note, setNote] = useState("");
  const options = downloadOptionsFor(code);

  const pick = async (opt: DownloadOption) => {
    setSheet(false);
    try {
      if (opt.id === "html") downloadHtmlFile(code, title);
      else if (opt.id === "png1") {
        if (!(await downloadPng(code, title, 1))) setNote("PNG नहीं बन सका (बाहरी फ़ॉन्ट या तस्वीर की वजह से)");
      } else if (opt.id === "png2") {
        if (!(await downloadPng(code, title, 2))) setNote("PNG नहीं बन सका (बाहरी फ़ॉन्ट या तस्वीर की वजह से)");
      } else if (opt.id === "pdf") {
        if (!printAsPdf(code)) setNote("पॉप-अप चालू करें, फिर दोबारा कोशिश करें");
      } else if (opt.id === "zip") {
        saveBlob(await zipBlob(splitHtmlFiles(code)), safeFileName(title, "zip"));
      } else if (opt.id === "pptx") {
        const ok = await downloadPptx(code, title);
        if (!ok) setNote("PPTX नहीं बन सका");
      }
    } catch {
      setNote("डाउनलोड नहीं हो सका, दोबारा कोशिश करें");
    }
  };

  return (
    <div className="artifact-panel" role="dialog" aria-modal="true" aria-label={title}>
      <header className="artifact-panel-bar">
        <button type="button" className="artifact-icon" onClick={onClose} aria-label="बंद करें">
          <CloseIcon />
        </button>
        <span className="artifact-panel-title">{title}</span>
        <button type="button" className="artifact-icon" onClick={onShare} aria-label="शेयर करें">
          <ShareIcon />
        </button>
        <button type="button" className="artifact-icon" onClick={() => setSheet(true)} aria-label="डाउनलोड">
          <DownloadIcon />
        </button>
      </header>
      {note ? <p className="artifact-note" role="status">{note}</p> : null}
      {!showCode ? (
        <div className="artifact-zoom" role="group" aria-label="ज़ूम">
          <button type="button" className="artifact-zoom-btn" onClick={() => setZoom((z) => Math.max(ZOOM_MIN, z - ZOOM_STEP))} aria-label="छोटा करें" disabled={zoom <= ZOOM_MIN}>−</button>
          <span className="artifact-zoom-level">{Math.round(zoom * 100)}%</span>
          <button type="button" className="artifact-zoom-btn" onClick={() => setZoom((z) => Math.min(ZOOM_MAX, z + ZOOM_STEP))} aria-label="बड़ा करें" disabled={zoom >= ZOOM_MAX}>+</button>
          <button type="button" className="artifact-zoom-fit" onClick={() => setZoom(1)} aria-label="स्क्रीन में फ़िट करें">फ़िट</button>
        </div>
      ) : null}
      <div className="artifact-panel-body" ref={bodyRef}>
        {showCode ? (
          <pre className="artifact-code"><code>{code}</code></pre>
        ) : (
          <div className="artifact-stage" style={{ width: LAYOUT_W * scale, height: box.h }}>{framed}</div>
        )}
      </div>
      {sheet ? (
        <div className="artifact-sheet-wrap" onClick={() => setSheet(false)}>
          <div className="artifact-sheet" role="menu" onClick={(e) => e.stopPropagation()}>
            <div className="artifact-sheet-grip" />
            {options.map((opt) => (
              <button type="button" role="menuitem" key={opt.id} className="artifact-sheet-item" onClick={() => void pick(opt)}>
                <span className="artifact-sheet-label">{opt.label}</span>
                <span className="artifact-sheet-hint">{opt.hint}</span>
              </button>
            ))}
            <button type="button" role="menuitem" className="artifact-sheet-item" onClick={() => { setSheet(false); onToggleCode(); }}>
              <span className="artifact-sheet-label">{showCode ? "प्रीव्यू देखें" : "कोड देखें"}</span>
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
