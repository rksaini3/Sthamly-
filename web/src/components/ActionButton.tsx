// Sthamly AI web: jawab ke neeche ek-click button. AI ```action``` block mein {"label","prompt"} deta hai.
// Click par "prompt" chat mein ek naye sandesh ki tarah jaata hai (planner aur jawab sab normal).
// Galat JSON ho to kuch nahi tootta: block code ki tarah dikhta hai.

import { createContext, useContext, useState } from "react";
import { parseLoose } from "./InlineForm";
import "./ActionButton.css";

export type ActionSpec = {
  label: string;
  prompt: string;
};

const MAX_LABEL = 40;
const MAX_PROMPT = 500;

export function parseActionSpec(raw: string): ActionSpec | null {
  try {
    const data = parseLoose(raw);
    if (typeof data !== "object" || data === null) return null;
    const o = data as Record<string, unknown>;
    if (typeof o.label !== "string" || typeof o.prompt !== "string") return null;
    const label = o.label.trim().slice(0, MAX_LABEL);
    const prompt = o.prompt.trim().slice(0, MAX_PROMPT);
    if (label.length === 0 || prompt.length === 0) return null;
    return { label, prompt };
  } catch {
    return null;
  }
}

// ChatPage yahan apna "bhejo" function deta hai (text -> chat mein naya sandesh, planner ke saath).
export const ActionSendContext = createContext<((text: string) => void) | null>(null);

export function ActionButton({ raw }: { raw: string }) {
  const spec = parseActionSpec(raw);
  const send = useContext(ActionSendContext);
  const [sent, setSent] = useState(false);

  if (spec === null) {
    return (
      <pre className="md-code-fallback">
        <code>{raw}</code>
      </pre>
    );
  }

  function onClick(): void {
    if (sent || send === null || spec === null) return;
    setSent(true);
    send(spec.prompt);
  }

  return (
    <button
      type="button"
      className="action-btn"
      onClick={onClick}
      disabled={sent || send === null}
    >
      {spec.label}
    </button>
  );
}
