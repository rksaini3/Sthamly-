// Sthamly AI web: jawab ka markdown text React elements mein dikhata hai.
// dangerouslySetInnerHTML kabhi nahi. Links sirf http/https, aur naye tab mein.

import type { ReactNode } from "react";
import { parseMarkdown, type Block, type Inline } from "../lib/markdown";
import "./Markdown.css";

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
      case "a":
        return (
          <a key={i} href={n.href} target="_blank" rel="noopener noreferrer">
            {renderInline(n.c)}
          </a>
        );
    }
  });
}

function renderBlock(b: Block, i: number, onImageOpen?: ImageOpen): ReactNode {
  switch (b.t) {
    case "img":
      return (
        <figure key={i} className="md-image">
          <button
            type="button"
            className="md-image-open"
            onClick={() => onImageOpen?.(b.src, b.alt)}
            aria-label={b.alt ? `${b.alt} बड़ा करके देखें` : "तस्वीर बड़ी करके देखें"}
          >
            <img src={b.src} alt={b.alt} loading="lazy" />
          </button>
          <figcaption>
            <a href={b.src} target="_blank" rel="noopener noreferrer" download>
              डाउनलोड करें
            </a>
          </figcaption>
        </figure>
      );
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
      return (
        <pre key={i} className="md-pre">
          <code>{b.v}</code>
        </pre>
      );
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

export function Markdown({ text, onImageOpen }: { text: string; onImageOpen?: ImageOpen }) {
  return <div className="md">{parseMarkdown(text).map((b, i) => renderBlock(b, i, onImageOpen))}</div>;
}