// Sthamly AI web: lamba jawab ek box mein, upar label aur copy/share icons (ChatGPT jaisa).
// Chhota jawab par ye box nahi banta; wahan jawab seedha dikhta hai.
// Copy aur share browser ki apni suvidha se chalte hain. Share na ho to copy hota hai.

import { useState, type ReactNode } from "react";
import "./LongAnswerCard.css";

// Is se lamba jawab maane jaayenge.
export const LONG_ANSWER_CHARS = 500;

export function isLongAnswer(text: string): boolean {
  return Array.from(text.trim()).length >= LONG_ANSWER_CHARS;
}

function Icon({ children }: { children: ReactNode }) {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {children}
    </svg>
  );
}

interface LongAnswerCardProps {
  text: string;
  children: ReactNode;
  // Card ke upar ka naam: agent ka naam, warna "जवाब".
  title?: string | null;
}

export function LongAnswerCard({ text, children, title }: LongAnswerCardProps) {
  const [copied, setCopied] = useState(false);
  const [shared, setShared] = useState(false);
  const canShare = typeof navigator !== "undefined" && typeof navigator.share === "function";

  async function copy(): Promise<void> {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      // Clipboard band ho to chup rehte hain; user khud select karke copy kar sakta hai.
    }
  }

  async function share(): Promise<void> {
    if (!canShare) {
      await copy();
      return;
    }
    try {
      await navigator.share({ text });
      setShared(true);
      window.setTimeout(() => setShared(false), 1500);
    } catch {
      // User ne share band kiya ya browser ne mana: kuch nahi karte.
    }
  }

  return (
    <section className="long-answer" aria-label="पूरा जवाब">
      <header className="long-answer-head">
        <span className="long-answer-label">
          <Icon>
            <path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z" />
            <path d="M14 3v6h6" />
            <path d="M8 13h8M8 17h5" />
          </Icon>
          <span>{title ?? "जवाब"}</span>
        </span>
        <div className="long-answer-tools">
          <button
            type="button"
            className="long-answer-btn"
            onClick={() => void copy()}
            aria-label={copied ? "कॉपी हो गया" : "पूरा जवाब कॉपी करें"}
            title={copied ? "कॉपी हो गया" : "कॉपी करें"}
          >
            <Icon>
              <rect x="9" y="9" width="11" height="11" rx="2" />
              <path d="M5 15V5a2 2 0 0 1 2-2h10" />
            </Icon>
          </button>
          <button
            type="button"
            className="long-answer-btn"
            onClick={() => void share()}
            aria-label={shared ? "शेयर हो गया" : "पूरा जवाब शेयर करें"}
            title={shared ? "शेयर हो गया" : "शेयर करें"}
          >
            <Icon>
              <circle cx="18" cy="5" r="3" />
              <circle cx="6" cy="12" r="3" />
              <circle cx="18" cy="19" r="3" />
              <path d="M8.6 13.5l6.8 4M15.4 6.5l-6.8 4" />
            </Icon>
          </button>
        </div>
      </header>
      <div className="long-answer-body">{children}</div>
    </section>
  );
}
