// Sthamly AI web: tasveer ko full-screen dekhne ka viewer.
// Neeche se: Crop (साइज़, 1:1 se 16:9 tak), Markup (draw), Download, Share, और सफ़ेद बैकग्राउंड.
// Crop aur markup device par hote hain (koi AI call nahi). Tasveer ka AI badlav (बैकग्राउंड हटाना) chat mein hi hota hai.
// Esc: pehle edit se wapas, phir viewer band. ✕ se band. Bahar ka background dhundhla rehta hai.

import { useCallback, useEffect, useState, type ReactNode } from "react";
import { toWhiteBackground } from "../lib/whiteBackground";
import { watermarkBlob } from "../lib/watermark";
import { ImageEditor, type EditMode } from "./ImageEditor";
import "./ImageViewer.css";

interface ImageViewerProps {
  src: string;
  alt: string;
  onClose: () => void;
  // Free plan: download aur share par "Sthamly" watermark.
  watermark?: boolean;
}

function Icon({ children }: { children: ReactNode }) {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {children}
    </svg>
  );
}

export function ImageViewer({ src, alt, onClose, watermark = false }: ImageViewerProps) {
  const [note, setNote] = useState<string | null>(null);
  const [mode, setMode] = useState<EditMode | "view">("view");
  const canShare = typeof navigator !== "undefined" && typeof navigator.share === "function";

  const handleNote = useCallback((n: string | null) => setNote(n), []);

  // Esc: pehle edit band karein, phir viewer. Peeche ka scroll rokna.
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key !== "Escape") return;
      if (mode !== "view") {
        setMode("view");
        setNote(null);
      } else {
        onClose();
      }
    }
    window.addEventListener("keydown", onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [onClose, mode]);

  // Paardarshi tasveer ko safed background ke saath download karna.
  async function downloadWhite(): Promise<void> {
    try {
      const blob = watermark
        ? await watermarkBlob(src, { white: true })
        : await toWhiteBackground(src);
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "sthamly-white.png";
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      setNote(null);
    } catch {
      setNote("सफ़ेद बैकग्राउंड नहीं बन सका। तस्वीर फिर से खोलें।");
    }
  }

  // Free plan: watermark wali tasveer ka download.
  async function downloadWatermarked(): Promise<void> {
    try {
      const blob = await watermarkBlob(src);
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "sthamly-image.png";
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch {
      setNote("तस्वीर डाउनलोड नहीं हो सकी। फिर से कोशिश करें।");
    }
  }

  async function share(): Promise<void> {
    if (!canShare) {
      setNote("इस browser में शेयर सुविधा नहीं है।");
      return;
    }
    try {
      const blob = watermark
        ? await watermarkBlob(src)
        : await (await fetch(src)).blob();
      const file = new File([blob], "sthamly-image.png", { type: blob.type || "image/png" });
      const nav = navigator as Navigator & { canShare?: (data: { files: File[] }) => boolean };
      if (nav.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], title: "Sthamly", text: alt });
      } else {
        await navigator.share({ title: "Sthamly", text: alt });
      }
      setNote(null);
    } catch {
      // User ne share band kiya, ya browser ne mana: kuch nahi.
    }
  }

  function openMode(next: EditMode): void {
    setNote(null);
    setMode(next);
  }

  return (
    <div className="iv-root" role="dialog" aria-modal="true" aria-label="तस्वीर देखें">
      <div className="iv-top">
        <button type="button" className="iv-btn" onClick={onClose} aria-label="बंद करें" title="बंद करें">
          <Icon>
            <path d="M18 6 6 18M6 6l12 12" />
          </Icon>
        </button>

        <div className="iv-top-right">
          {watermark ? (
            <button
              type="button"
              className="iv-btn"
              onClick={() => void downloadWatermarked()}
              aria-label="डाउनलोड करें"
              title="डाउनलोड करें"
            >
              <Icon>
                <path d="M12 4v11M7 10l5 5 5-5M5 20h14" />
              </Icon>
            </button>
          ) : (
            <a
              className="iv-btn"
              href={src}
              download="sthamly-image.png"
              aria-label="डाउनलोड करें"
              title="डाउनलोड करें"
            >
              <Icon>
                <path d="M12 4v11M7 10l5 5 5-5M5 20h14" />
              </Icon>
            </a>
          )}
          <button
            type="button"
            className="iv-share"
            onClick={() => void downloadWhite()}
            title="सफ़ेद बैकग्राउंड के साथ डाउनलोड"
          >
            सफ़ेद बैकग्राउंड
          </button>
          <button type="button" className="iv-share" onClick={() => void share()}>
            शेयर
          </button>
        </div>
      </div>

      {mode === "view" ? (
        <div className="iv-stage">
          <img className="iv-img" src={src} alt={alt} draggable={false} onContextMenu={(e) => e.preventDefault()} style={{ WebkitTouchCallout: "none", userSelect: "none" }} />
        </div>
      ) : (
        <div className="iv-stage iv-stage-edit">
          <ImageEditor src={src} alt={alt} mode={mode} onNote={handleNote} />
        </div>
      )}

      {mode === "view" ? (
        <div className="iv-bottom" role="toolbar" aria-label="तस्वीर के औज़ार">
          <button type="button" className="iv-tool" onClick={() => openMode("crop")}>
            <span className="iv-tool-icon">
              <Icon>
                <path d="M6 2v14a2 2 0 0 0 2 2h14M2 6h14a2 2 0 0 1 2 2v14" />
              </Icon>
            </span>
            <span className="iv-tool-label">साइज़</span>
          </button>
          <button type="button" className="iv-tool" onClick={() => openMode("markup")}>
            <span className="iv-tool-icon">
              <Icon>
                <path d="M12 20h9" />
                <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" />
              </Icon>
            </span>
            <span className="iv-tool-label">मार्कअप</span>
          </button>
        </div>
      ) : (
        <div className="iv-bottom">
          <button
            type="button"
            className="iv-tool"
            onClick={() => {
              setMode("view");
              setNote(null);
            }}
          >
            <span className="iv-tool-icon">
              <Icon>
                <path d="M19 12H5M11 6l-6 6 6 6" />
              </Icon>
            </span>
            <span className="iv-tool-label">वापस</span>
          </button>
        </div>
      )}

      {note !== null && (
        <p className="iv-note" role="status">
          {note}
        </p>
      )}
    </div>
  );
}
