// Sthamly web: chat ke naam ke aage ka "⋯" menu. Pin, naam badalna, project mein jodna, hatana.
// ChatGPT wala popup, lekin sirf wahi kaam jo Sthamly par chalte hain (archive abhi nahi).
import { useEffect, useRef, useState } from "react";
import { renameConversation } from "../api/client";
import { t } from "../lib/uiText";
import type { SupportedLanguage } from "../lib/languages";
import { ProjectPicker } from "./ProjectPicker";

interface ChatRowMenuProps {
  lang: SupportedLanguage;
  conversationId: string;
  title: string;
  pinned: boolean;
  busy: boolean;
  getAccessToken: () => Promise<string | null>;
  onTogglePin: () => void;
  onRenamed: (title: string) => void;
  onDelete: () => void;
}

export function ChatRowMenu(p: ChatRowMenuProps) {
  const [open, setOpen] = useState(false);
  const [renaming, setRenaming] = useState(false);
  const [draft, setDraft] = useState(p.title);
  const [err, setErr] = useState<string | null>(null);
  const [showProject, setShowProject] = useState(false);
  const wrapRef = useRef<HTMLDivElement | null>(null);

  // Bahar click ya Escape par popup band.
  useEffect(() => {
    if (!open) return;
    function onDown(e: MouseEvent) {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) close();
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") close();
    }
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  function close() {
    setOpen(false);
    setRenaming(false);
    setShowProject(false);
    setErr(null);
    setDraft(p.title);
  }

  async function saveRename() {
    const next = draft.trim();
    if (next.length === 0 || next === p.title) {
      close();
      return;
    }
    try {
      const token = await p.getAccessToken();
      if (!token) throw new Error("no token");
      const res = await renameConversation(token, p.conversationId, next);
      p.onRenamed(res.title);
      close();
    } catch {
      setErr(t(p.lang, "renameCancel"));
    }
  }

  return (
    <div className="crm-wrap" ref={wrapRef}>
      <button
        type="button"
        className="cs-item-act crm-trigger"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={t(p.lang, "chatMore")}
        title={t(p.lang, "chatMore")}
        disabled={p.busy}
      >
        <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
          <circle cx="5" cy="12" r="1.8" fill="currentColor" />
          <circle cx="12" cy="12" r="1.8" fill="currentColor" />
          <circle cx="19" cy="12" r="1.8" fill="currentColor" />
        </svg>
      </button>

      {open && (
        <div className="crm-pop" role="menu">
          {renaming ? (
            <div className="crm-rename">
              <input
                className="crm-input"
                value={draft}
                maxLength={120}
                autoFocus
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") void saveRename();
                }}
                aria-label={t(p.lang, "renameChat")}
              />
              {err && <p className="crm-err">{err}</p>}
              <div className="crm-row-btns">
                <button type="button" className="crm-btn" onClick={close}>
                  {t(p.lang, "renameCancel")}
                </button>
                <button type="button" className="crm-btn crm-primary" onClick={() => void saveRename()}>
                  {t(p.lang, "renameSave")}
                </button>
              </div>
            </div>
          ) : showProject ? (
            <div className="crm-project">
              <ProjectPicker
                conversationId={p.conversationId}
                currentProjectId={null}
                getAccessToken={p.getAccessToken}
              />
              <button type="button" className="crm-item" onClick={() => setShowProject(false)}>
                ← {t(p.lang, "renameCancel")}
              </button>
            </div>
          ) : (
            <>
              <button
                type="button"
                className="crm-item"
                role="menuitem"
                onClick={() => {
                  close();
                  p.onTogglePin();
                }}
              >
                <span className="crm-ico"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 17v5" /><path d="M9 3h6l-1 6 3 3v2H7v-2l3-3-1-6z" /></svg></span>{t(p.lang, p.pinned ? "pinOn" : "pinOff")}
              </button>
              <button
                type="button"
                className="crm-item"
                role="menuitem"
                onClick={() => setRenaming(true)}
              >
                <span className="crm-ico"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 20h9" /><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" /></svg></span>{t(p.lang, "renameChat")}
              </button>
              <button
                type="button"
                className="crm-item"
                role="menuitem"
                onClick={() => setShowProject(true)}
              >
                <span className="crm-ico"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" /></svg></span>{t(p.lang, "addToProject")}
              </button>
              <button
                type="button"
                className="crm-item crm-danger"
                role="menuitem"
                onClick={() => {
                  close();
                  p.onDelete();
                }}
              >
                <span className="crm-ico"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 6h18" /><path d="M8 6V4h8v2" /><path d="M19 6l-1 14H6L5 6" /></svg></span>{t(p.lang, "deleteChatMenu")}
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
}
