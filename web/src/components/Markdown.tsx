// Sthamly AI web: jawab ka markdown text React elements mein dikhata hai.
// dangerouslySetInnerHTML kabhi nahi. Links sirf http/https, aur naye tab mein.

import { useEffect, useState, type ReactNode } from "react";
import { useAuth } from "../auth/AuthProvider";
import { getDownloadUrl } from "../api/create";
import "katex/dist/katex.min.css";
import { renderMath } from "../lib/mathRender";
import { appViewId, parseMarkdown, slideViewId, type Block, type Inline } from "../lib/markdown";
import { AppPreview } from "./AppPreview";
import { HtmlPreview } from "./HtmlPreview";
import { InlineForm, parseFormSpec } from "./InlineForm";
import { ActionButton, parseActionSpec } from "./ActionButton";
import "./Markdown.css";

// Code block: upar bhasha ka naam aur "कॉपी करें" button. Clipboard band ho to chup rehta hai.
// Link ke andar ka saadha text (preview ke naam ke liye).
function plainText(nodes: Inline[]): string {
  return nodes
    .map((n) => ("v" in n ? n.v : "c" in n ? plainText(n.c) : ""))
    .join("")
    .trim();
}

function CodeBlock({ code, lang }: { code: string; lang?: string }) {
  const [copied, setCopied] = useState(false);
  // HTML code: chat mein seedha live preview (artifact jaisa). Code "कोड देखें" se.
  if ((lang ?? "").toLowerCase() === "html" && /<(!doctype|html|body|div|style|script)/i.test(code)) {
    return <HtmlPreview code={code} />;
  }

  async function copy(): Promise<void> {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      // Clipboard nahi mila: kuch nahi karte.
    }
  }

  return (
    <div className="md-codewrap">
      <div className="md-codehead">
        <span className="md-codelang">{lang ?? "कोड"}</span>
        <button type="button" className="md-copy" onClick={() => void copy()} aria-live="polite">
          {copied ? "कॉपी हो गया" : "कॉपी करें"}
        </button>
      </div>
      <pre className="md-pre">
        <code>{code}</code>
      </pre>
    </div>
  );
}

function renderInline(nodes: Inline[]): ReactNode[] {
  return nodes.map((n, i) => {
    switch (n.t) {
      case "text":
        return n.v;
      case "b":
        return <strong key={i}>{renderInline(n.c)}</strong>;
      case "i":
        return <em key={i}>{renderInline(n.c)}</em>;
      case "code":
        return (
          <code key={i} className="md-code">
            {n.v}
          </code>
        );
      case "a": {
        const appId = appViewId(n.href);
        if (appId !== null) {
          return <AppPreview key={i} id={appId} title={plainText(n.c)} />;
        }
        const slideId = slideViewId(n.href);
        if (slideId !== null) {
          // Presentation: website jaisa card aur full-screen viewer (download, share, code).
          return <AppPreview key={i} id={slideId} title={plainText(n.c)} basePath="/api/slide" />;
        }
        if (/डाउनलोड करें/.test(plainText(n.c))) {
          return <FileDownloadLink key={i} href={n.href} label={plainText(n.c)} />;
        }
        return (
          <a key={i} href={n.href} target="_blank" rel="noopener noreferrer">
            {renderInline(n.c)}
          </a>
        );
      }
      case "math":
        // KaTeX ka HTML (trust:false). Formula ka text pehle se escape hota hai.
        return (
          <span
            key={i}
            className={n.display ? "md-math md-math-block" : "md-math"}
            dangerouslySetInnerHTML={{ __html: renderMath(n.v, n.display) }}
          />
        );
    }
  });
}

// Document ka download: naye tab ki jagah file seedha phone mein download hoti hai (signed link par bhi)।
const MIME_EXT: Record<string, string> = {
  "application/pdf": "pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": "docx",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": "xlsx",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation": "pptx",
  "text/html": "html",
  "text/markdown": "md",
  "text/plain": "txt",
};

function FileDownloadLink({ href, label }: { href: string; label: string }) {
  const [busy, setBusy] = useState(false);
  async function download(): Promise<void> {
    if (busy) return;
    setBusy(true);
    try {
      const res = await fetch(href);
      if (!res.ok) throw new Error("download_failed");
      const blob = await res.blob();
      const ext = MIME_EXT[blob.type.split(";")[0] ?? ""] ?? "bin";
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `sthamly-file.${ext}`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 10000);
    } catch {
      // Download na ho to link naye tab mein khol dete hain
      window.open(href, "_blank", "noopener,noreferrer");
    } finally {
      setBusy(false);
    }
  }
  return (
    <button type="button" className="md-file-download" onClick={() => void download()} disabled={busy}>
      {busy ? "डाउनलोड हो रहा है…" : label}
    </button>
  );
}

// Tasveer par phone ka apna menu (copy, edit, save) na khule
const IMG_NO_MENU: React.CSSProperties = { WebkitTouchCallout: "none", userSelect: "none" };

// Save hui chat mein tasveer ka stable path (/api/create/<id>/image). Signed link 1 ghante mein expire hota hai,
// isliye dikhane se pehle naya link laate hain.
const STABLE_IMG_RE = /^\/api\/create\/([0-9a-f-]{36})\/image$/i;

function ImageFigure({ src, alt, onImageOpen, onImageShare, url }: { src: string; alt: string; onImageOpen?: ImageOpen; onImageShare?: ImageOpen; url: string | null }) {
  return (
    <figure className="md-image">
      <button
        type="button"
        className="md-image-open"
        onClick={() => url && onImageOpen?.(url, alt)}
        aria-label={alt ? `${alt} बड़ा करके देखें` : "तस्वीर बड़ी करके देखें"}
      >
        <img src={url ?? src} alt={alt} loading="lazy" draggable={false} onContextMenu={(e) => e.preventDefault()} style={IMG_NO_MENU} />
      </button>
      <figcaption>
        {/* Share bhi in-app viewer se hota hai (free plan ka watermark wahin lagta hai) */}
        <button type="button" className="md-image-download" onClick={() => url && (onImageShare ?? onImageOpen)?.(url, alt)}>
          शेयर करें
        </button>
      </figcaption>
    </figure>
  );
}

// Save hui tasveer: naya signed link Worker se laakar dikhata hai.
function StableImage({ id, alt, onImageOpen, onImageShare }: { id: string; alt: string; onImageOpen?: ImageOpen; onImageShare?: ImageOpen }) {
  const { getAccessToken } = useAuth();
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const token = await getAccessToken();
        if (!token) return;
        const signed = await getDownloadUrl(token, id);
        if (!cancelled) setUrl(signed);
      } catch {
        // Link na mile to tasveer ki jagah khaali frame
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [id, getAccessToken]);
  if (url === null) return <figure className="md-image md-image-loading" aria-label={alt} />;
  return <ImageFigure src="" alt={alt} onImageOpen={onImageOpen} onImageShare={onImageShare} url={url} />;
}

function renderBlock(b: Block, i: number, onImageOpen?: ImageOpen, onImageShare?: ImageOpen): ReactNode {
  switch (b.t) {
    case "img": {
      const stable = STABLE_IMG_RE.exec(b.src);
      if (stable && stable[1]) {
        return <StableImage key={i} id={stable[1]} alt={b.alt} onImageOpen={onImageOpen} onImageShare={onImageShare} />;
      }
      return <ImageFigure key={i} src={b.src} alt={b.alt} onImageOpen={onImageOpen} onImageShare={onImageShare} url={b.src} />;
    }
    case "p":
      return <p key={i}>{renderInline(b.c)}</p>;
    case "h":
      return (
        <p key={i} className={`md-heading md-h${b.level}`}>
          {renderInline(b.c)}
        </p>
      );
    case "ul":
      return (
        <ul key={i}>
          {b.items.map((item, j) => (
            <li key={j}>{renderInline(item)}</li>
          ))}
        </ul>
      );
    case "ol":
      return (
        <ol key={i}>
          {b.items.map((item, j) => (
            <li key={j}>{renderInline(item)}</li>
          ))}
        </ol>
      );
    case "code":
      // ```form``` block chat ke andar form ban jaata hai.
      // AI kabhi ```json``` mein bhi form bhej deta hai: valid form ho to wahi form dikhao.
      if (b.lang === "form" || (b.lang === "json" && parseFormSpec(b.v) !== null)) {
        return <InlineForm key={i} raw={b.v} />;
      }
      // ```action``` block: ek click ka button (sawal chat mein apne-aap jaata hai).
      if (b.lang === "action" && parseActionSpec(b.v) !== null) {
        return <ActionButton key={i} raw={b.v} />;
      }
      return <CodeBlock key={i} code={b.v} lang={b.lang} />;
    case "table":
      return (
        <div key={i} className="md-table-wrap">
          <table className="md-table">
            <thead>
              <tr>
                {b.head.map((cell, j) => (
                  <th key={j}>{renderInline(cell)}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {b.rows.map((row, r) => (
                <tr key={r}>
                  {row.map((cell, j) => (
                    <td key={j}>{renderInline(cell)}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
  }
}

type ImageOpen = (src: string, alt: string) => void;

export function Markdown({ text, onImageOpen, onImageShare }: { text: string; onImageOpen?: ImageOpen; onImageShare?: ImageOpen }) {
  return <div className="md">{parseMarkdown(text).map((b, i) => renderBlock(b, i, onImageOpen, onImageShare))}</div>;
}