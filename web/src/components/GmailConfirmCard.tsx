// Gmail draft dikhata hai. "भेजें" dabane par hi email jaata hai.
import type { ConfirmRequest } from "../api/client";
import { cancelGmailAction, confirmGmailAction } from "../api/gmailActions";
import type { ConfirmState } from "../lib/chatUtils";
import "./GmailConfirmCard.css";

interface Props {
  req: ConfirmRequest;
  state: ConfirmState;
  note?: string;
  getToken: () => Promise<string | null>;
  onChange: (next: { confirmState: ConfirmState; confirmNote?: string }) => void;
}

export function GmailConfirmCard({ req, state, note, getToken, onChange }: Props) {
  const a = req.arguments;
  const to = typeof a.to === "string" ? a.to : null;
  const subject = typeof a.subject === "string" ? a.subject : null;
  const body = typeof a.body === "string" ? a.body : null;
  // Email wala layout nahi hai to app ke saare arguments dikhte hain.
  const generic = to === null && subject === null && body === null;
  const done = state === "sent" || state === "cancelled";
  const summary = req.summary ?? [];
  const title = generic ? (summary[0] ?? req.tool.replace(/_/g, " ").toLowerCase()) : "ईमेल ड्राफ्ट";

  async function run(kind: "confirm" | "cancel") {
    const token = await getToken();
    if (!token) {
      onChange({ confirmState: "failed", confirmNote: "सेशन खत्म हो गया। फिर से login करें।" });
      return;
    }
    onChange({ confirmState: "sending" });
    try {
      const res = kind === "confirm"
        ? await confirmGmailAction(token, req.action_id)
        : await cancelGmailAction(token, req.action_id);
      onChange({
        confirmState: kind === "cancel" ? "cancelled" : res.ok ? "sent" : "failed",
        confirmNote: res.message,
      });
    } catch {
      onChange({ confirmState: "failed", confirmNote: "कुछ गड़बड़ हुई। फिर कोशिश करें।" });
    }
  }

  return (
    <section className="gmail-card" aria-label={title}>
      {generic ? (
        <>
          <p className="gmail-card-title">{title}</p>
          {summary.length > 1 ? (
            <dl className="gmail-card-fields">
              {summary.slice(1).map((line, i) => {
                const idx = line.indexOf(": ");
                return idx > 0 ? (
                  <span key={i} style={{ display: "contents" }}>
                    <dt>{line.slice(0, idx)}</dt>
                    <dd>{line.slice(idx + 2)}</dd>
                  </span>
                ) : (
                  <dd key={i} style={{ gridColumn: "1 / -1" }}>{line}</dd>
                );
              })}
            </dl>
          ) : null}
          <details className="gmail-card-details">
            <summary>तकनीकी विवरण</summary>
            <pre className="gmail-card-body">{JSON.stringify(a, null, 2)}</pre>
          </details>
        </>
      ) : (
        <>
          <dl className="gmail-card-fields">
            <dt>को</dt>
            <dd>{to}</dd>
            <dt>विषय</dt>
            <dd>{subject}</dd>
          </dl>
          <pre className="gmail-card-body">{body}</pre>
        </>
      )}
      {state === "pending" || state === "sending" || state === "failed" ? (
        <div className="gmail-card-actions">
          <button type="button" className="gmail-card-btn ghost" disabled={state === "sending"} onClick={() => run("cancel")}>
            रद्द करें
          </button>
          <button type="button" className="gmail-card-btn" disabled={state === "sending"} onClick={() => run("confirm")}>
            {state === "sending" ? "हो रहा है…" : generic ? "पुष्टि करें" : "भेजें"}
          </button>
        </div>
      ) : null}
      {note ? <p className="gmail-card-note" role="status">{note}</p> : null}
      {done && !note ? <p className="gmail-card-note">{state === "sent" ? "ईमेल भेज दिया गया।" : "ईमेल रद्द कर दिया गया।"}</p> : null}
    </section>
  );
}
