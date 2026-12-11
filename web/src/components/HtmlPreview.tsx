// Sthamly AI web: chat mein HTML code block ka live preview (Claude ke artifact jaisa).
// Sandbox iframe mein chalta hai (script chale, cookies aur hamara data nahi). "कोड देखें" se code bhi dikhta hai.
// Download aur share sirf browser mein hote hain: koi server call, koi model call nahi, isliye kharcha zero.
import { useState } from "react";
import "./HtmlPreview.css";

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
    // User ne share band kiya to kuch nahi; baaki errors par niche copy wala rasta.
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
  const [showCode, setShowCode] = useState(false);
  const [note, setNote] = useState("");

  const onShare = async () => {
    const msg = await shareHtml(code);
    setNote(msg);
    if (msg) setTimeout(() => setNote(""), 2500);
  };

  return (
    <figure className="html-preview">
      <figcaption className="html-preview-head">
        <span className="html-preview-title">प्रीव्यू</span>
        <div className="html-preview-actions">
          {note ? <span className="html-preview-note" role="status">{note}</span> : null}
          <button type="button" className="html-preview-btn" onClick={() => setShowCode((v) => !v)}>
            {showCode ? "प्रीव्यू देखें" : "कोड देखें"}
          </button>
          <button type="button" className="html-preview-btn" onClick={() => downloadHtml(code)}>
            डाउनलोड
          </button>
          <button type="button" className="html-preview-btn" onClick={onShare}>
            शेयर
          </button>
        </div>
      </figcaption>
      {showCode ? (
        <pre className="html-preview-code"><code>{code}</code></pre>
      ) : (
        <iframe
          className="html-preview-frame"
          srcDoc={code}
          title="प्रीव्यू"
          sandbox="allow-scripts"
          referrerPolicy="no-referrer"
        />
      )}
    </figure>
  );
}
