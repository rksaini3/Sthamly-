// Sthamly AI web: chat mein banai website ka card (Claude ke artifact jaisa). Card par kahin bhi click karo to
// full-screen panel khulta hai: wahan live site (sandbox iframe), aur download, share aur code. Chat mein iframe
// nahi, taaki click use ko roke nahi.
import { useState } from "react";
import { API_BASE } from "../lib/apiBase";
import { ArtifactPanel } from "./ArtifactPanel";
import "./HtmlPreview.css";

interface AppPreviewProps {
  id: string;
  title: string;
  // Worker ka rasta: website ke liye /api/app, presentation ke liye /api/slide.
  basePath?: "/api/app" | "/api/slide";
}

export function AppPreview({ id, title, basePath = "/api/app" }: AppPreviewProps) {
  const [open, setOpen] = useState(false);
  const [code, setCode] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [showCode, setShowCode] = useState(false);
  const [note, setNote] = useState("");
  const viewUrl = `${API_BASE}${basePath}/${id}`;
  const label = title.length > 0 ? title : basePath === "/api/slide" ? "प्रेज़ेंटेशन" : "वेबसाइट";

  function flash(message: string) {
    setNote(message);
    window.setTimeout(() => setNote(""), 2200);
  }

  // Pehli baar khulne par HTML laate hain (download aur code ke liye). Dobara turant khulta hai.
  async function openPanel() {
    if (loading) return;
    if (code !== null) {
      setOpen(true);
      return;
    }
    setLoading(true);
    try {
      const res = await fetch(viewUrl);
      if (!res.ok) throw new Error("bad_status");
      setCode(await res.text());
      setOpen(true);
    } catch {
      flash("यह अभी नहीं खुल पाया। दोबारा कोशिश करें।");
    } finally {
      setLoading(false);
    }
  }

  async function share(): Promise<void> {
    try {
      if (typeof navigator.share === "function") {
        await navigator.share({ title: label, url: viewUrl });
        return;
      }
      await navigator.clipboard.writeText(viewUrl);
      flash("लिंक कॉपी हो गया");
    } catch {
      // Share ya clipboard nahi mila, ya user ne radd kiya: kuch nahi karte.
    }
  }

  return (
    <>
      <figure className="html-preview">
        <button type="button" className="html-preview-card" onClick={() => void openPanel()}>
          <span className="html-preview-title">{label}</span>
          <span className="html-preview-sub">{loading ? "खुल रहा है…" : basePath === "/api/slide" ? "प्रेज़ेंटेशन · खोलें" : "पेज · खोलें"}</span>
        </button>
        {note ? <span className="html-preview-note" role="status">{note}</span> : null}
      </figure>
      {open && code !== null ? (
        <ArtifactPanel
          title={label}
          code={code}
          showCode={showCode}
          onToggleCode={() => setShowCode((v) => !v)}
          onShare={() => void share()}
          onClose={() => setOpen(false)}
        >
          <iframe
            className="html-preview-frame"
            src={viewUrl}
            title={label}
            sandbox="allow-scripts"
            referrerPolicy="no-referrer"
          />
        </ArtifactPanel>
      ) : null}
    </>
  );
}
