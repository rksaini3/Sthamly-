// Sthamly AI web: neeche se khulne wala chhota panel (Bottom Sheet). Bahar dabane ya Esc par band.

import { useEffect, type ReactNode } from "react";
import "./BottomSheet.css";

interface Props {
  title: string;
  onClose: () => void;
  children: ReactNode;
}

export function BottomSheet({ title, onClose, children }: Props) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className="bs-overlay" onClick={onClose}>
      <section className="bs-panel" role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.stopPropagation()}>
        <header className="bs-head">
          <h2>{title}</h2>
          <button type="button" className="bs-close" onClick={onClose} aria-label="बंद करें">✕</button>
        </header>
        <div className="bs-body">{children}</div>
      </section>
    </div>
  );
}
