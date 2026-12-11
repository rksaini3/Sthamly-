// Sthamly AI web: chat mein banai website ka live preview. Sandbox iframe mein chalti hai
// (script chale, par bahar ka network, cookies, aur hamare app ka data nahi). Neeche "पूरा खोलें" aur "शेयर".
import { useState } from "react";
import { API_BASE } from "../lib/apiBase";
import "./AppPreview.css";

interface AppPreviewProps {
  id: string;
  title: string;
}

export function AppPreview({ id, title }: AppPreviewProps) {
  const [copied, setCopied] = useState(false);
  const viewUrl = `${API_BASE}/api/app/${id}`;
  const label = title.length > 0 ? title : "वेबसाइट";

  async function share(): Promise<void> {
    try {
      if (typeof navigator.share === "function") {
        await navigator.share({ title: label, url: viewUrl });
        return;
      }
      await navigator.clipboard.writeText(viewUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Share ya clipboard nahi mila, ya user ne radd kiya: kuch nahi karte.
    }
  }

  return (
    <figure className="app-preview">
      <figcaption className="app-preview-head">
        <span className="app-preview-title">{label}</span>
        <span className="app-preview-actions">
          <a className="app-preview-btn" href={viewUrl} target="_blank" rel="noopener noreferrer">
            पूरा खोलें
          </a>
          <button type="button" className="app-preview-btn" onClick={() => void share()}>
            {copied ? "लिंक कॉपी हुआ" : "शेयर"}
          </button>
        </span>
      </figcaption>
      <iframe
        className="app-preview-frame"
        src={viewUrl}
        title={label}
        sandbox="allow-scripts"
        loading="lazy"
        referrerPolicy="no-referrer"
      />
    </figure>
  );
}
