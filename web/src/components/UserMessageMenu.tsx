// Sthamly AI web: user ke sawal ka ⋮ menu. Copy, टेक्स्ट चुनें, सवाल बदलें, और प्रॉम्प्ट शेयर.
// Menu body mein portal hota hai aur button ke paas fixed position par khulta hai, taaki phone par kat na jaaye.
// Sab browser ki apni suvidha se: server ki zaroorat nahi.

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import "./UserMessageMenu.css";

interface UserMessageMenuProps {
  text: string;
  disabled?: boolean;
  onEdit: () => void;
}

const MENU_WIDTH = 220;
const MENU_HEIGHT_GUESS = 200;
const GAP = 6;
const EDGE = 8;

interface MenuPos {
  top: number;
  left: number;
}

// Button ke hisaab se menu ki jagah: neeche khali ho to neeche, warna upar. Screen ke andar hi.
function placeMenu(anchor: DOMRect): MenuPos {
  const maxLeft = window.innerWidth - MENU_WIDTH - EDGE;
  const left = Math.max(EDGE, Math.min(anchor.right - MENU_WIDTH, maxLeft));
  const below = anchor.bottom + GAP;
  const fitsBelow = below + MENU_HEIGHT_GUESS <= window.innerHeight - EDGE;
  const top = fitsBelow ? below : Math.max(EDGE, anchor.top - GAP - MENU_HEIGHT_GUESS);
  return { top, left };
}

export function UserMessageMenu({ text, disabled = false, onEdit }: UserMessageMenuProps) {
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState<MenuPos | null>(null);
  const [copied, setCopied] = useState(false);
  const [selecting, setSelecting] = useState(false);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const canShare = typeof navigator !== "undefined" && typeof navigator.share === "function";

  function toggle(): void {
    if (open) {
      setOpen(false);
      return;
    }
    const rect = triggerRef.current?.getBoundingClientRect();
    if (!rect) return;
    setPos(placeMenu(rect));
    setOpen(true);
  }

  // Menu ke bahar click, Esc, scroll ya screen badalne par band.
  useEffect(() => {
    if (!open) return;
    function onDown(e: Event) {
      const target = e.target as Node;
      if (menuRef.current?.contains(target) || triggerRef.current?.contains(target)) return;
      setOpen(false);
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    function onMove() {
      setOpen(false);
    }
    document.addEventListener("mousedown", onDown);
    document.addEventListener("touchstart", onDown);
    document.addEventListener("keydown", onKey);
    window.addEventListener("scroll", onMove, true);
    window.addEventListener("resize", onMove);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("touchstart", onDown);
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("scroll", onMove, true);
      window.removeEventListener("resize", onMove);
    };
  }, [open]);

  // Menu asli height dekh kar jagah theek karna (pehle guess se).
  useLayoutEffect(() => {
    if (!open || !triggerRef.current || !menuRef.current) return;
    const rect = triggerRef.current.getBoundingClientRect();
    const real = menuRef.current.getBoundingClientRect();
    const below = rect.bottom + GAP;
    const fitsBelow = below + real.height <= window.innerHeight - EDGE;
    const top = fitsBelow ? below : Math.max(EDGE, rect.top - GAP - real.height);
    if (pos === null || Math.abs(pos.top - top) > 1) setPos({ top, left: pos?.left ?? EDGE });
  }, [open, pos]);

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

  const menu =
    open && pos !== null
      ? createPortal(
          <div
            ref={menuRef}
            className="um-menu"
            role="menu"
            style={{ top: pos.top, left: pos.left, width: MENU_WIDTH }}
          >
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
          </div>,
          document.body,
        )
      : null;

  return (
    <div className="um-root">
      <button
        ref={triggerRef}
        type="button"
        className="msg-action icon um-trigger"
        aria-label="सवाल के और विकल्प"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={toggle}
        disabled={disabled}
      >
        ⋮
      </button>
      {copied && <span className="um-copied" role="status">कॉपी हो गया</span>}

      {menu}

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
