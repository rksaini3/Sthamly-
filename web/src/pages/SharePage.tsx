// Sthamly AI web: share kiya gaya chat (public, bina login). Snapshot dikhta hai: share ke waqt tak ki baatein.
import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { readSharedChat, type SharedChat } from "../api/client";
import { Markdown } from "../components/Markdown";

export function SharePage() {
  const { token = "" } = useParams<{ token: string }>();
  const [chat, setChat] = useState<SharedChat | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    // Search engine index na kare: share ki gayi chat public SEO page nahi hai.
    let meta = document.querySelector<HTMLMetaElement>('meta[name="robots"]');
    if (!meta) {
      meta = document.createElement("meta");
      meta.name = "robots";
      document.head.appendChild(meta);
    }
    meta.content = "noindex, nofollow";
    return () => {
      meta?.setAttribute("content", "index, follow");
    };
  }, []);

  useEffect(() => {
    let alive = true;
    readSharedChat(token)
      .then((c) => alive && setChat(c))
      .catch((e: unknown) => alive && setError(e instanceof Error ? e.message : "लिंक नहीं खुल सका।"));
    return () => {
      alive = false;
    };
  }, [token]);

  useEffect(() => {
    if (chat) document.title = `${chat.title} · Sthamly`;
  }, [chat]);

  return (
    <main className="share-page">
      <header className="share-head">
        <Link to="/" className="share-brand">Sthamly</Link>
        <span className="muted small">साझा की गई चैट</span>
      </header>

      {error !== null && <p className="share-error" role="alert">{error}</p>}
      {error === null && chat === null && <p className="muted">लोड हो रहा है…</p>}

      {chat !== null && (
        <>
          <h1 className="share-title">{chat.title}</h1>
          <p className="muted small">
            {new Date(chat.created_at).toLocaleDateString("hi-IN")} को साझा की गई।
            {chat.truncated ? " लंबी चैट का शुरुआती हिस्सा दिख रहा है।" : ""}
          </p>
          <div className="share-thread">
            {chat.messages.map((m, i) => (
              <section key={i} className={`share-msg ${m.role}`}>
                <div className="share-who">{m.role === "user" ? "सवाल" : "Sthamly"}</div>
                {m.role === "assistant" ? <Markdown text={m.content} /> : <p className="share-q">{m.content}</p>}
              </section>
            ))}
          </div>
          <p className="muted small share-foot">यह Sthamly AI की साझा की गई चैट है। जवाब सिर्फ़ जानकारी के लिए हैं।</p>
        </>
      )}
    </main>
  );
}
