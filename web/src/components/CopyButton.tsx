// Sthamly AI web: sawal ke neeche "कॉपी" button. Clipboard band ho to chup rehta hai, user khud select karke copy kar sakta hai.

import { useState } from "react";

interface CopyButtonProps {
  text: string;
}

export function CopyButton({ text }: CopyButtonProps) {
  const [copied, setCopied] = useState(false);

  async function copy(): Promise<void> {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      // Clipboard nahi mila: kuch nahi dikhate.
    }
  }

  return (
    <button type="button" className="msg-action" onClick={() => void copy()}>
      <svg
        width="16"
        height="16"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        focusable="false"
      >
        <rect x="9" y="9" width="11" height="11" rx="2" />
        <path d="M5 15V5a2 2 0 0 1 2-2h10" />
      </svg>
      <span>{copied ? "कॉपी हो गया" : "कॉपी"}</span>
    </button>
  );
}
