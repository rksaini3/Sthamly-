// Sthamly AI web: chat ke andar form. AI ```form``` block mein JSON deta hai, yahan use form ki tarah dikhaya jaata hai.
// Submit par values ek saaf message ki tarah chat mein jaati hain, aur AI wahin jawab deta hai.
// JSON galat ho to kuch nahi tootta: block code ki tarah dikhta hai.

import { createContext, useContext, useState, type FormEvent } from "react";
import "./InlineForm.css";

export type FormField = {
  name: string;
  label: string;
  type: "number" | "text" | "textarea" | "select";
  default?: string;
  options?: string[];
};

export type FormSpec = {
  title: string;
  submit: string;
  fields: FormField[];
};

const FIELD_TYPES = ["number", "text", "textarea", "select"] as const;
const MAX_FIELDS = 8;

// AI ke JSON mein aam galtiyan: trailing comma, smart quotes. Pehle seedha parse, fir theek karke.
export function parseLoose(raw: string): unknown {
  try {
    return JSON.parse(raw);
  } catch {
    const fixed = raw
      .replace(/[\u201C\u201D]/g, '"')
      .replace(/[\u2018\u2019]/g, "'")
      .replace(/,\s*([}\]])/g, "$1");
    return JSON.parse(fixed);
  }
}

export function parseFormSpec(raw: string): FormSpec | null {
  try {
    const data = parseLoose(raw);
    if (typeof data !== "object" || data === null) return null;
    const o = data as Record<string, unknown>;
    if (!Array.isArray(o.fields)) return null;

    const fields: FormField[] = [];
    for (const f of o.fields.slice(0, MAX_FIELDS)) {
      if (typeof f !== "object" || f === null) return null;
      const x = f as Record<string, unknown>;
      if (typeof x.name !== "string" || typeof x.label !== "string") return null;
      const type = FIELD_TYPES.find((t) => t === x.type) ?? "text";
      fields.push({
        name: x.name.slice(0, 40),
        label: x.label.slice(0, 120),
        type,
        default: typeof x.default === "string" ? x.default.slice(0, 2000) : undefined,
        options: Array.isArray(x.options)
          ? x.options.filter((v): v is string => typeof v === "string").slice(0, 20)
          : undefined,
      });
    }
    if (fields.length === 0) return null;

    return {
      title: typeof o.title === "string" ? o.title.slice(0, 100) : "फ़ॉर्म",
      submit: typeof o.submit === "string" ? o.submit.slice(0, 40) : "भेजें",
      fields,
    };
  } catch {
    return null;
  }
}

// ChatPage yahan apna "bhejo" function deta hai (text -> chat mein naya sandesh).
export const FormSubmitContext = createContext<((text: string) => void) | null>(null);

function initialValues(spec: FormSpec | null): Record<string, string> {
  const out: Record<string, string> = {};
  for (const f of spec?.fields ?? []) {
    out[f.name] = f.default ?? (f.type === "select" ? (f.options?.[0] ?? "") : "");
  }
  return out;
}

export function InlineForm({ raw }: { raw: string }) {
  const spec = parseFormSpec(raw);
  const send = useContext(FormSubmitContext);
  const [values, setValues] = useState<Record<string, string>>(() => initialValues(spec));
  const [sent, setSent] = useState(false);

  if (spec === null) {
    return (
      <pre className="md-code-fallback">
        <code>{raw}</code>
      </pre>
    );
  }

  function setValue(name: string, value: string): void {
    setValues((prev) => ({ ...prev, [name]: value }));
  }

  function onSubmit(e: FormEvent<HTMLFormElement>): void {
    e.preventDefault();
    if (sent || send === null || spec === null) return;
    const lines = spec.fields.map((f) => `${f.label}: ${(values[f.name] ?? "").trim() || "-"}`);
    setSent(true);
    send(`${spec.title}\n${lines.join("\n")}`);
  }

  return (
    <form className="inline-form" onSubmit={onSubmit} aria-label={spec.title}>
      <p className="inline-form-title">{spec.title}</p>
      {spec.fields.map((f) => {
        const id = `if-${f.name}`;
        const value = values[f.name] ?? "";
        return (
          <label key={f.name} className="inline-form-field" htmlFor={id}>
            <span>{f.label}</span>
            {f.type === "textarea" ? (
              <textarea id={id} rows={4} value={value} disabled={sent} onChange={(e) => setValue(f.name, e.target.value)} />
            ) : f.type === "select" ? (
              <select id={id} value={value} disabled={sent} onChange={(e) => setValue(f.name, e.target.value)}>
                {(f.options ?? []).map((o) => <option key={o} value={o}>{o}</option>)}
              </select>
            ) : (
              <input
                id={id}
                type="text"
                inputMode={f.type === "number" ? "decimal" : "text"}
                value={value}
                disabled={sent}
                onChange={(e) => setValue(f.name, e.target.value)}
              />
            )}
          </label>
        );
      })}
      {sent ? (
        <p className="inline-form-sent">भेज दिया गया। जवाब नीचे आ रहा है।</p>
      ) : (
        <button type="submit" className="inline-form-submit" disabled={send === null}>
          {spec.submit}
        </button>
      )}
    </form>
  );
}
