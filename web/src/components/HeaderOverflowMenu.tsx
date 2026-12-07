// Top bar ka ⋮ (तीन बिंदु) menu. Share, Export, Project जैसे बटन इसके अंदर रहते हैं,
// और सिर्फ़ क्लिक करने पर खुलते हैं, ताकि "नई चैट" का बटन हमेशा दिखे।
// बाहर क्लिक करने या Escape दबाने पर बंद हो जाता है।

import type { ReactNode } from "react";
import { useEffect, useRef, useState } from "react";
import "./HeaderOverflowMenu.css";

interface HeaderOverflowMenuProps {
  children: ReactNode;
}

export function HeaderOverflowMenu({ children }: HeaderOverflowMenuProps) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent | TouchEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("touchstart", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("touchstart", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div className="hom" ref={wrapRef}>
      <button
        type="button"
        className="htb-icon-btn"
        onClick={() => setOpen((v) => !v)}
        aria-label="और विकल्प"
        aria-haspopup="true"
        aria-expanded={open}
        title="और विकल्प"
      >
        <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <circle cx="12" cy="5" r="2" />
          <circle cx="12" cy="12" r="2" />
          <circle cx="12" cy="19" r="2" />
        </svg>
      </button>
      {open && (
        <div className="hom-panel" role="menu" onClick={(e) => e.stopPropagation()}>
          {children}
        </div>
      )}
    </div>
  );
}
