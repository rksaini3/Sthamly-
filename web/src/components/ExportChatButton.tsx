import type { ReactNode } from "react";
// Sthamly AI web: chat export ka button. Menu mein do rasta: text file, ya PDF (print dialog se "Save as PDF").
import { useEffect, useRef, useState } from "react";
import { chatToPrintHtml, chatToText, downloadText, exportFileBase, printHtml, type ExportMessage } from "../lib/exportChat";
import { allArtifactsZip, collectChatArtifacts } from "../lib/artifactFiles";
import { saveBlob, safeFileName } from "./ArtifactDownloads";
import "./ExportChatButton.css";

interface ExportChatButtonProps {
  title: string;
  messages: ExportMessage[];
  rowIcon?: ReactNode;
  rowLabel?: string;
}

export function ExportChatButton({ title, messages, rowIcon, rowLabel }: ExportChatButtonProps) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement | null>(null);

  // Menu ke bahar click ya Esc par band.
  useEffect(() => {
    if (!open) return;
    function onDown(e: MouseEvent) {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpen(false);
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", onDown);
    window.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  function onText(): void {
    downloadText(exportFileBase(title), chatToText(title, messages));
    setOpen(false);
  }

  function onPdf(): void {
    printHtml(chatToPrintHtml(title, messages));
    setOpen(false);
  }

  const onArtifacts = async () => {
    setOpen(false);
    const items = collectChatArtifacts(messages);
    if (items.length === 0) return;
    const blob = await allArtifactsZip(items);
    saveBlob(blob, safeFileName(title || "sthamly-artifacts", "zip"));
  };

  return (
    <div className="export-wrap" ref={wrapRef}>
      {rowLabel ? (
        <button type="button" role="menuitem" className="chm-item" onClick={() => setOpen((v) => !v)} aria-expanded={open}>
          {rowIcon}
          <span>{rowLabel}</span>
        </button>
      ) : (
      <button
        type="button"
        className="htb-icon-btn"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="चैट निर्यात करें"
        title="चैट निर्यात करें"
      >
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M12 3v12M7 10l5 5 5-5M5 21h14" />
        </svg>
      </button>
      )}
      {open && (
        <div className="export-menu" role="menu">
          <button type="button" role="menuitem" onClick={onText}>टेक्स्ट फ़ाइल (.txt)</button>
          <button type="button" role="menuitem" onClick={onPdf}>PDF (प्रिंट से सेव करें)</button>
          {collectChatArtifacts(messages).length > 0 ? (
            <button type="button" role="menuitem" onClick={() => void onArtifacts()}>
              सभी आर्टिफ़ैक्ट (ZIP)
            </button>
          ) : null}
        </div>
      )}
    </div>
  );
}
