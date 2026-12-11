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
                📌 {t(p.lang, p.pinned ? "pinOn" : "pinOff")}
              </button>
              <button
                type="button"
                className="crm-item"
                role="menuitem"
                onClick={() => setRenaming(true)}
              >
                ✏️ {t(p.lang, "renameChat")}
              </button>
              <button
                type="button"
                className="crm-item"
                role="menuitem"
                onClick={() => setShowProject(true)}
              >
                📁 {t(p.lang, "addToProject")}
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
                🗑 {t(p.lang, "deleteChatMenu")}
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
}
