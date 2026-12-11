// Sthamly AI web: chat mein HTML code block ka live preview (Claude ke artifact jaisa).
// Sandbox iframe mein chalta hai (script chale, cookies aur hamara data nahi). "कोड देखें" se code bhi dikhta hai.
import { useState } from "react";
import "./HtmlPreview.css";

export function HtmlPreview({ code }: { code: string }) {
  const [showCode, setShowCode] = useState(false);
  return (
    <figure className="html-preview">
      <figcaption className="html-preview-head">
        <span className="html-preview-title">प्रीव्यू</span>
        <button type="button" className="html-preview-btn" onClick={() => setShowCode((v) => !v)}>
          {showCode ? "प्रीव्यू देखें" : "कोड देखें"}
        </button>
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
