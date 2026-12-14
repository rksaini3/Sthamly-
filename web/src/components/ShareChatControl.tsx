import type { ReactNode } from "react";
// Sthamly AI web: chat ka share link banane, copy karne aur band karne ka chhota panel.
// Chetavani: jiske paas link hai wo is chat ka snapshot dekh sakta hai.
import { useEffect, useRef, useState } from "react";
import { createShare, getShareToken, revokeShare } from "../api/client";
import "./ExportChatButton.css";

interface ShareChatControlProps {
  conversationId: string;
  getAccessToken: () => Promise<string | null>;
  rowIcon?: ReactNode;
  rowLabel?: string;
}

export function ShareChatControl({ conversationId, getAccessToken, rowIcon, rowLabel }: ShareChatControlProps) {
  const [open, setOpen] = useState(false);
  const [shareToken, setShareToken] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const wrapRef = useRef<HTMLDivElement | null>(null);

  // Band hone par click ya Esc.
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

  // Chat badlne par purana panel ka state band.
  useEffect(() => {
    setOpen(false);
    setShareToken(null);
    setMsg(null);
  }, [conversationId]);

  async function toggle(): Promise<void> {
    const next = !open;
    setOpen(next);
    setMsg(null);
    if (!next) return;
    const token = await getAccessToken();
    if (!token) return setMsg("लिंक बनाने के लिए पहले लॉग-इन करें।");
    try {
      const res = await getShareToken(token, conversationId);
      setShareToken(res.token);
    } catch {
      setMsg("लिंक की स्थिति नहीं मिली।");
    }
  }

  async function onCreate(): Promise<void> {
    if (busy) return;
    setBusy(true);
    setMsg(null);
    try {
      const token = await getAccessToken();
      if (!token) throw new Error("login");
      const res = await createShare(token, conversationId);
      setShareToken(res.token);
      setMsg("लिंक बन गया। इसे कॉपी करें।");
    } catch (err) {
      setMsg(err instanceof Error && err.message !== "login" ? err.message : "लिंक नहीं बन पाया।");
    } finally {
      setBusy(false);
    }
  }

  async function onRevoke(): Promise<void> {
    if (busy) return;
    setBusy(true);
    setMsg(null);
    try {
      const token = await getAccessToken();
      if (!token) throw new Error("login");
      await revokeShare(token, conversationId);
      setShareToken(null);
      setMsg("लिंक बंद हो गया। पुराना लिंक अब नहीं खुलेगा।");
    } catch {
      setMsg("लिंक बंद नहीं हो पाया।");
    } finally {
      setBusy(false);
    }
  }

  async function onCopy(): Promise<void> {
    if (shareToken === null) return;
    const url = `${window.location.origin}/share/${shareToken}`;
    try {
      await navigator.clipboard.writeText(url);
      setMsg("लिंक कॉपी हो गया।");
    } catch {
      setMsg(url);
    }
  }

  return (
    <div className="export-wrap" ref={wrapRef}>
      {rowLabel ? (
        <button type="button" role="menuitem" className="chm-item" onClick={() => void toggle()} aria-expanded={open}>
          {rowIcon}
          <span>{rowLabel}</span>
        </button>
      ) : (
      <button
        type="button"
        className="htb-icon-btn"
        onClick={() => void toggle()}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label="चैट साझा करें"
        title="चैट साझा करें"
      >
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="18" cy="5" r="3" />
          <circle cx="6" cy="12" r="3" />
          <circle cx="18" cy="19" r="3" />
          <path d="M8.6 13.5l6.8 4M15.4 6.5l-6.8 4" />
        </svg>
      </button>
      )}
      {open && (
        <div className="export-menu share-panel" role="dialog" aria-label="चैट साझा करें">
          <p className="share-warn">
            जिसके पास यह लिंक होगा, वह इस चैट की बातें पढ़ सकता है। लिंक बनाने के समय तक की बातें दिखेंगी।
          </p>
          {shareToken === null ? (
            <button type="button" onClick={() => void onCreate()} disabled={busy}>
              लिंक बनाएँ
            </button>
          ) : (
            <>
              <button type="button" onClick={() => void onCopy()}>लिंक कॉपी करें</button>
              <button type="button" onClick={() => void onRevoke()} disabled={busy}>लिंक बंद करें</button>
            </>
          )}
          {msg !== null && <p className="share-msg-line" role="status">{msg}</p>}
        </div>
      )}
    </div>
  );
}
