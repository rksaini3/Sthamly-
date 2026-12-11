// Sthamly AI web: chat mein HTML code block ka live preview (Claude ke artifact jaisa).
// Login ho to HTML worker par save hota hai (/api/app/<id>), jahan Tailwind aur icon CDN chalte hain.
// Login na ho ya save fail ho to purana srcdoc preview (sandbox, bina CDN) dikhta hai.
// Download aur share browser mein hote hain: koi model call nahi.
import { useEffect, useState } from "react";
import { useAuth } from "../auth/AuthProvider";
import { API_BASE } from "../lib/apiBase";
import { openPrintWindow, writeAndPrint } from "../lib/printWindow";
import "./HtmlPreview.css";

// Ek hi HTML dobara save na ho (chat dobara khulne par bhi): code -> file id.
const savedIds = new Map<string, string>();

function downloadHtml(code: string) {
  const blob = new Blob([code], { type: "text/html;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "sthamly-preview.html";
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

async function shareHtml(code: string): Promise<string> {
  const file = new File([code], "sthamly-preview.html", { type: "text/html" });
  const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean };
  try {
    if (nav.share && nav.canShare && nav.canShare({ files: [file] })) {
      await nav.share({ files: [file], title: "Sthamly प्रीव्यू" });
      return "";
    }
  } catch (err) {
    if (err instanceof DOMException && err.name === "AbortError") return "";
  }
  try {
    await navigator.clipboard.writeText(code);
    return "कोड कॉपी हो गया";
  } catch {
    downloadHtml(code);
    return "फ़ाइल डाउनलोड हो गई";
  }
}

export function HtmlPreview({ code }: { code: string }) {
  const { getAccessToken } = useAuth();
  const [showCode, setShowCode] = useState(false);
  const [note, setNote] = useState("");
  const [fileId, setFileId] = useState<string | null>(savedIds.get(code) ?? null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (fileId || showCode) return;
    let cancelled = false;
    setSaving(true);
    (async () => {
      try {
        const token = await getAccessToken();
        if (!token) return;
        const res = await fetch(`${API_BASE}/api/preview`, {
          method: "POST",
          headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
          body: JSON.stringify({ html: code }),
        });
        if (!res.ok) return;
        const body = (await res.json()) as { id?: string };
        if (body.id) {
          savedIds.set(code, body.id);
          if (!cancelled) setFileId(body.id);
        }
      } catch {
        // Save nahi hua: srcdoc preview hi chalega.
      } finally {
        if (!cancelled) setSaving(false);
      }
    })();
    return () => {
      cancelled = true;
    };
    // code badalne par hi save karein; token getter stable hai.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [code, showCode]);

  // PDF: save hue preview ko naye tab mein print dialog ke saath kholte hain (browser ka "PDF mein save").
  const flash = (msg: string) => {
    setNote(msg);
    setTimeout(() => setNote(""), 3000);
  };

  // Save hua ho to worker wala page (Tailwind/icon ke saath) print ke liye khulta hai.
  // Login na ho ya save na hua ho to yahin ka code naye window mein print hota hai (CDN libraries ke bina).
  const onPdf = () => {
    if (fileId) {
      const w = window.open(`${API_BASE}/api/app/${fileId}?print=1`, "_blank");
      if (w) w.opener = null;
      else flash("पॉप-अप की इजाज़त दें, फिर PDF दबाएँ");
      return;
    }
    const w = openPrintWindow();
    if (!w) {
      flash("पॉप-अप की इजाज़त दें, फिर PDF दबाएँ");
      return;
    }
    writeAndPrint(w, code, 600);
  };

  const onShare = async () => {
    const msg = await shareHtml(code);
    setNote(msg);
    if (msg) setTimeout(() => setNote(""), 2500);
  };

  const frame = fileId ? (
    <iframe
      className="html-preview-frame"
      src={`${API_BASE}/api/app/${fileId}`}
      title="प्रीव्यू"
      sandbox="allow-scripts"
      referrerPolicy="no-referrer"
    />
  ) : (
    <iframe
      className="html-preview-frame"
      srcDoc={code}
      title="प्रीव्यू"
      sandbox="allow-scripts"
      referrerPolicy="no-referrer"
    />
  );

  return (
    <figure className="html-preview">
      <figcaption className="html-preview-head">
        <span className="html-preview-title">प्रीव्यू{saving ? " · सेव हो रहा है" : ""}</span>
        <div className="html-preview-actions">
          {note ? <span className="html-preview-note" role="status">{note}</span> : null}
          <button type="button" className="html-preview-btn" onClick={() => setShowCode((v) => !v)}>
            {showCode ? "प्रीव्यू देखें" : "कोड देखें"}
          </button>
          <button type="button" className="html-preview-btn" onClick={() => downloadHtml(code)}>
            डाउनलोड
          </button>
          <button type="button" className="html-preview-btn" onClick={onPdf}>
            PDF
          </button>
          <button type="button" className="html-preview-btn" onClick={onShare}>
            शेयर
          </button>
        </div>
      </figcaption>
      {showCode ? <pre className="html-preview-code"><code>{code}</code></pre> : frame}
    </figure>
  );
}
