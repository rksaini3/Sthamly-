// Sthamly AI web: jawab ke neeche ek-click button. AI ```action``` block mein {"label","prompt"} deta hai.
// Click par "prompt" chat mein ek naye sandesh ki tarah jaata hai (planner aur jawab sab normal).
// Galat JSON ho to kuch nahi tootta: block code ki tarah dikhta hai.

import { createContext, useContext, useState } from "react";
import { parseLoose } from "./InlineForm";
import { PLUGINS, TOOLS_ENABLED } from "../lib/plugins";
import "./ActionButton.css";

// Button ya to chat mein sawal bhejta hai (prompt), ya kisi built-in tool ko kholta hai (href).
export type ActionSpec = {
  label: string;
  prompt?: string;
  href?: string;
};

// Tool link sirf "/plugins?tool=<id>" ka hi maana jaata hai, aur id sirf asli tools ki.
export function toolHrefOk(href: string): boolean {
  if (!TOOLS_ENABLED) return false;
  const m = /^\/plugins\?tool=([a-z]+)$/.exec(href);
  return m !== null && PLUGINS.some((p) => p.id === m[1]);
}

const MAX_LABEL = 40;
const MAX_PROMPT = 500;

export function parseActionSpec(raw: string): ActionSpec | null {
  try {
    const data = parseLoose(raw);
    if (typeof data !== "object" || data === null) return null;
    const o = data as Record<string, unknown>;
    if (typeof o.label !== "string") return null;
    const label = o.label.trim().slice(0, MAX_LABEL);
    if (label.length === 0) return null;
    if (typeof o.href === "string") {
      const href = o.href.trim();
      return toolHrefOk(href) ? { label, href } : null;
    }
    if (typeof o.prompt !== "string") return null;
    const prompt = o.prompt.trim().slice(0, MAX_PROMPT);
    if (prompt.length === 0) return null;
    return { label, prompt };
  } catch {
    return null;
  }
}

// ChatPage yahan apna "bhejo" function deta hai (text -> chat mein naya sandesh, planner ke saath).
export const ActionSendContext = createContext<((text: string) => void) | null>(null);

// Tool link wala block (href) chat mein kuch nahi dikhata; code ki tarah bhi nahi.
function isToolLinkBlock(raw: string): boolean {
  try {
    const data = parseLoose(raw);
    return typeof data === "object" && data !== null && typeof (data as Record<string, unknown>).href === "string";
  } catch {
    return false;
  }
}

export function ActionButton({ raw }: { raw: string }) {
  const spec = parseActionSpec(raw);
  const send = useContext(ActionSendContext);
  const [sent, setSent] = useState(false);

  if (spec === null && isToolLinkBlock(raw)) return null;
  if (spec === null) {
    return (
      <pre className="md-code-fallback">
        <code>{raw}</code>
      </pre>
    );
  }

  if (spec.href !== undefined) {
    return (
      <a className="action-btn" href={spec.href}>
        {spec.label}
      </a>
    );
  }

  function onClick(): void {
    if (sent || send === null || spec === null || spec.prompt === undefined) return;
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
