// Sthamly AI web: artifact ka full-screen panel (Claude ke artifact jaisa). Chat mein sirf ek card rehta hai;
// download, share aur code yahan, ek hi jagah par. Chat ke bubble mein buttons nahi.
import { useState, type ReactNode } from "react";
import { downloadOptionsFor, downloadHtmlFile, downloadPng, downloadPptx, printAsPdf, type DownloadOption } from "./ArtifactDownloads";
import { splitHtmlFiles, zipBlob } from "../lib/artifactFiles";
import { saveBlob, safeFileName } from "./ArtifactDownloads";
import "./ArtifactPanel.css";

interface Props {
  title: string;
  code: string;
  showCode: boolean;
  onToggleCode: () => void;
  onShare: () => void;
  onClose: () => void;
  children: ReactNode;
}

export function ArtifactPanel({ title, code, showCode, onToggleCode, onShare, onClose, children }: Props) {
  const [sheet, setSheet] = useState(false);
  const [note, setNote] = useState("");
  const options = downloadOptionsFor(code);

  const pick = async (opt: DownloadOption) => {
    setSheet(false);
    try {
      if (opt.id === "html") downloadHtmlFile(code, title);
      else if (opt.id === "pdf") {
        if (!printAsPdf(code)) setNote("पॉप-अप चालू करें, फिर दोबारा कोशिश करें");
      } else if (opt.id === "png") {
        if (!(await downloadPng(code, title))) setNote("PNG नहीं बन सका (बाहरी फ़ॉन्ट या तस्वीर की वजह से)");
      } else if (opt.id === "zip") {
        saveBlob(await zipBlob(splitHtmlFiles(code)), safeFileName(title, "zip"));
      } else if (opt.id === "pptx") {
        const ok = await downloadPptx(code, title);
        if (!ok) setNote("PPTX नहीं बन सका");
      }
    } catch {
      setNote("डाउनलोड नहीं हो सका, दोबारा कोशिश करें");
    }
  };

  return (
    <div className="artifact-panel" role="dialog" aria-modal="true" aria-label={title}>
      <header className="artifact-panel-bar">
        <button type="button" className="artifact-icon" onClick={onClose} aria-label="बंद करें">✕</button>
        <span className="artifact-panel-title">{title}</span>
        <button type="button" className="artifact-icon" onClick={onShare} aria-label="शेयर करें">↑</button>
        <button type="button" className="artifact-icon" onClick={() => setSheet(true)} aria-label="डाउनलोड">⤓</button>
      </header>
      {note ? <p className="artifact-note" role="status">{note}</p> : null}
      <div className="artifact-panel-body">
        {showCode ? <pre className="artifact-code"><code>{code}</code></pre> : children}
      </div>
      {sheet ? (
        <div className="artifact-sheet-wrap" onClick={() => setSheet(false)}>
          <div className="artifact-sheet" role="menu" onClick={(e) => e.stopPropagation()}>
            <div className="artifact-sheet-grip" />
            {options.map((opt) => (
              <button type="button" role="menuitem" key={opt.id} className="artifact-sheet-item" onClick={() => void pick(opt)}>
                <span className="artifact-sheet-label">{opt.label}</span>
                <span className="artifact-sheet-hint">{opt.hint}</span>
              </button>
            ))}
            <button type="button" role="menuitem" className="artifact-sheet-item" onClick={() => { setSheet(false); onToggleCode(); }}>
              <span className="artifact-sheet-label">{showCode ? "प्रीव्यू देखें" : "कोड देखें"}</span>
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
