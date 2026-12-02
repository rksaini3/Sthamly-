// Sthamly AI web: user ke sawal ke neeche ⋮ menu. Copy, टेक्स्ट चुनें, सवाल बदलें, और प्रॉम्प्ट शेयर.
// Sab browser ki apni suvidha se: server ki zaroorat nahi.

import { useEffect, useRef, useState } from "react";
import "./UserMessageMenu.css";

interface UserMessageMenuProps {
  text: string;
  disabled?: boolean;
  onEdit: () => void;
}

export function UserMessageMenu({ text, disabled = false, onEdit }: UserMessageMenuProps) {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [selecting, setSelecting] = useState(false);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const canShare = typeof navigator !== "undefined" && typeof navigator.share === "function";

  // Menu ke bahar click ya Esc par band.
  useEffect(() => {
    if (!open) return;
    function onDown(e: MouseEvent) {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen(false);
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  async function copy(): Promise<void> {
    setOpen(false);
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      // Clipboard band ho to chup: user "टेक्स्ट चुनें" se khud copy kar sakta hai.
    }
  }

  async function share(): Promise<void> {
    setOpen(false);
    if (!canShare) {
      await copy();
      return;
    }
    try {
      await navigator.share({ text, title: "Sthamly" });
    } catch {
      // User ne share band kiya: kuch nahi.
    }
  }

  return (
    <div className="um-root" ref={rootRef}>
      <button
        type="button"
        className="msg-action icon um-trigger"
        aria-label="सवाल के और विकल्प"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        disabled={disabled}
      >
        ⋮
      </button>
      {copied && <span className="um-copied" role="status">कॉपी हो गया</span>}

      {open && (
        <div className="um-menu" role="menu">
          <button type="button" role="menuitem" className="um-item" onClick={() => void copy()}>
            <Glyph>
              <rect x="9" y="9" width="11" height="11" rx="2" />
              <path d="M5 15V5a2 2 0 0 1 2-2h10" />
            </Glyph>
            <span>कॉपी करें</span>
          </button>
          <button
            type="button"
            role="menuitem"
            className="um-item"
            onClick={() => {
              setOpen(false);
              setSelecting(true);
            }}
          >
            <Glyph>
              <path d="M4 7V4h16v3M9 20h6M12 4v16" />
            </Glyph>
            <span>टेक्स्ट चुनें</span>
          </button>
          <button
            type="button"
            role="menuitem"
            className="um-item"
            onClick={() => {
              setOpen(false);
              onEdit();
            }}
          >
            <Glyph>
              <path d="M12 20h9" />
              <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" />
            </Glyph>
            <span>सवाल बदलें</span>
          </button>
          <button type="button" role="menuitem" className="um-item" onClick={() => void share()}>
            <Glyph>
              <circle cx="18" cy="5" r="3" />
              <circle cx="6" cy="12" r="3" />
              <circle cx="18" cy="19" r="3" />
              <path d="M8.6 13.5l6.8 4M15.4 6.5l-6.8 4" />
            </Glyph>
            <span>सवाल शेयर करें</span>
          </button>
        </div>
      )}

      {selecting && (
        <div className="um-select-backdrop" role="dialog" aria-modal="true" aria-label="सवाल का टेक्स्ट">
          <div className="um-select-card">
            <p className="um-select-hint">नीचे के टेक्स्ट को दबाकर चुनें और कॉपी करें।</p>
            <div className="um-select-text">{text}</div>
            <button type="button" className="um-select-close" onClick={() => setSelecting(false)}>
              बंद करें
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function Glyph({ children }: { children: React.ReactNode }) {
  return (
    <svg
      width="16"
      height="16"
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
