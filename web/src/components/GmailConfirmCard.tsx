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
  const { to, subject, body } = req.arguments;
  const done = state === "sent" || state === "cancelled";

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
    <section className="gmail-card" aria-label="ईमेल ड्राफ्ट">
      <dl className="gmail-card-fields">
        <dt>को</dt>
        <dd>{to}</dd>
        <dt>विषय</dt>
        <dd>{subject}</dd>
      </dl>
      <pre className="gmail-card-body">{body}</pre>
      {state === "pending" || state === "sending" || state === "failed" ? (
        <div className="gmail-card-actions">
          <button type="button" className="gmail-card-btn ghost" disabled={state === "sending"} onClick={() => run("cancel")}>
            रद्द करें
          </button>
          <button type="button" className="gmail-card-btn" disabled={state === "sending"} onClick={() => run("confirm")}>
            {state === "sending" ? "भेजा जा रहा है…" : "भेजें"}
          </button>
        </div>
      ) : null}
      {note ? <p className="gmail-card-note" role="status">{note}</p> : null}
      {done && !note ? <p className="gmail-card-note">{state === "sent" ? "ईमेल भेज दिया गया।" : "ईमेल रद्द कर दिया गया।"}</p> : null}
    </section>
  );
}
