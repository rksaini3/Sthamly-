// Sthamly AI web: "मेरी नोटबुक" page. Notes list + editor.
// Auto-save: likhne ke 800ms baad save. Note badalne ya page band hone par pehle hi save hota hai (kuch nahi khota).
// Save fail ho to pending text rakha jaata hai aur 5 second baad dobara koshish hoti hai.
// Feature 'notebook' band ho to App.tsx ka FeatureGate is page ko nahi dikhata.

import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../auth/AuthProvider";
import { createNote, listNotes, removeNote, saveNote, type Note } from "../api/notebook";
import "./NotebookPage.css";

const SAVE_DELAY_MS = 800;
const RETRY_DELAY_MS = 5000;

type SaveState = "idle" | "saving" | "saved" | "error";

interface Pending {
  id: string;
  title?: string;
  body?: string;
}

function formatDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString("hi-IN", { day: "numeric", month: "short" });
}

const SAVE_LABEL: Record<SaveState, string> = {
  idle: "",
  saving: "सेव हो रहा है…",
  saved: "सेव हो गया",
  error: "सेव नहीं हुआ — दोबारा लिखें",
};

export function NotebookPage() {
  const { getAccessToken } = useAuth();
  const [notes, setNotes] = useState<Note[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [saveState, setSaveState] = useState<SaveState>("idle");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const pendingRef = useRef<Pending | null>(null);
  const timerRef = useRef<number | null>(null);

  const selected = notes.find((n) => n.id === selectedId) ?? null;

  const tokenOrThrow = useCallback(async (): Promise<string> => {
    const token = await getAccessToken();
    if (!token) throw new Error("no-token");
    return token;
  }, [getAccessToken]);

  const clearTimer = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  // Jo badlav save nahi hua, use abhi bhejta hai.
  const flush = useCallback(async (): Promise<void> => {
    clearTimer();
    const pending = pendingRef.current;
    if (!pending) return;
    pendingRef.current = null;

    setSaveState("saving");
    try {
      const token = await tokenOrThrow();
      const { id, ...patch } = pending;
      const updated = await saveNote(token, id, patch);
      setNotes((prev) =>
        prev.map((n) => (n.id === id ? { ...n, updated_at: updated.updated_at } : n)),
      );
      setSaveState("saved");
    } catch {
      // Jo naya likha gaya ho, woh purane pending ke upar hi rahe.
      pendingRef.current = pendingRef.current ?? pending;
      setSaveState("error");
      timerRef.current = window.setTimeout(() => void flush(), RETRY_DELAY_MS);
    }
  }, [clearTimer, tokenOrThrow]);

  const scheduleSave = useCallback(
    (id: string, patch: { title?: string; body?: string }) => {
      setNotes((prev) => prev.map((n) => (n.id === id ? { ...n, ...patch } : n)));

      const base: Pending = pendingRef.current?.id === id ? pendingRef.current : { id };
      pendingRef.current = { ...base, ...patch };

      clearTimer();
      setSaveState("saving");
      timerRef.current = window.setTimeout(() => void flush(), SAVE_DELAY_MS);
    },
    [clearTimer, flush],
  );

  // Notes load karna.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const token = await tokenOrThrow();
        const list = await listNotes(token);
        if (!cancelled) {
          setNotes(list);
          setLoading(false);
        }
      } catch {
        if (!cancelled) {
          setLoadError(true);
          setLoading(false);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [tokenOrThrow]);

  // Page band hone par bacha hua badlav save karna.
  useEffect(() => {
    return () => {
      void flush();
    };
  }, [flush]);

  async function handleSelect(id: string) {
    await flush();
    setNotice(null);
    setSelectedId(id);
    setSaveState("idle");
  }

  async function handleBackToList() {
    await flush();
    setSelectedId(null);
  }

  async function handleNew() {
    await flush();
    setNotice(null);
    setBusy(true);
    try {
      const token = await tokenOrThrow();
      const note = await createNote(token);
      setNotes((prev) => [note, ...prev]);
      setSelectedId(note.id);
      setSaveState("idle");
    } catch {
      setNotice("नया नोट नहीं बन पाया। थोड़ी देर बाद कोशिश करें।");
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete() {
    if (!selected) return;
    if (!window.confirm("यह नोट हमेशा के लिए हट जाएगा। पक्का?")) return;

    clearTimer();
    if (pendingRef.current?.id === selected.id) pendingRef.current = null;

    try {
      const token = await tokenOrThrow();
      await removeNote(token, selected.id);
      setNotes((prev) => prev.filter((n) => n.id !== selected.id));
      setSelectedId(null);
      setSaveState("idle");
      setNotice(null);
    } catch {
      setNotice("नोट हटाया नहीं जा सका। दोबारा कोशिश करें।");
    }
  }

  if (loading) {
    return (
      <div className="nb-page">
        <div className="nb-status">लोड हो रहा है…</div>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="nb-page">
        <div className="nb-status">नोट्स नहीं खुले। थोड़ी देर बाद दोबारा कोशिश करें।</div>
      </div>
    );
  }

  return (
    <div className="nb-page">
      <header className="nb-top">
        <Link to="/chat" className="nb-back" aria-label="चैट पर वापस">
          ←
        </Link>
        <h1 className="nb-heading">मेरी नोटबुक</h1>
        <button type="button" className="nb-new" onClick={() => void handleNew()} disabled={busy}>
          + नया नोट
        </button>
      </header>

      <div className={`nb-layout${selected ? " is-editing" : ""}`}>
        <aside className="nb-list" aria-label="नोट्स की सूची">
          {notes.length === 0 && (
            <p className="nb-empty">अभी कोई नोट नहीं है। “+ नया नोट” दबाएँ।</p>
          )}
          <ul>
            {notes.map((n) => (
              <li key={n.id}>
                <button
                  type="button"
                  className={`nb-item${n.id === selectedId ? " is-active" : ""}`}
                  onClick={() => void handleSelect(n.id)}
                >
                  <span className="nb-item-title">{n.title.trim() || "बिना शीर्षक"}</span>
                  <span className="nb-item-meta">
                    {formatDate(n.updated_at)}
                    {n.body.trim() !== "" && ` · ${n.body.trim().slice(0, 40)}`}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </aside>

        <section className="nb-editor" aria-label="नोट लिखें">
          {selected ? (
            <>
              <div className="nb-editor-bar">
                <button type="button" className="nb-to-list" onClick={() => void handleBackToList()}>
                  ← सूची
                </button>
                <span className="nb-save" role="status" aria-live="polite">
                  {SAVE_LABEL[saveState]}
                </span>
                <button type="button" className="nb-delete" onClick={() => void handleDelete()}>
                  हटाएँ
                </button>
              </div>
              <input
                className="nb-title"
                value={selected.title}
                placeholder="शीर्षक"
                maxLength={200}
                onChange={(e) => scheduleSave(selected.id, { title: e.target.value })}
              />
              <textarea
                className="nb-body"
                value={selected.body}
                placeholder="यहाँ लिखें…"
                onChange={(e) => scheduleSave(selected.id, { body: e.target.value })}
              />
            </>
          ) : (
            <div className="nb-placeholder">कोई नोट चुनें, या नया नोट बनाएँ।</div>
          )}
        </section>
      </div>

      {notice && (
        <p className="nb-notice" role="alert">
          {notice}
        </p>
      )}
    </div>
  );
}