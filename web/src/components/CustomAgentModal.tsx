import { useState } from "react";
import "./CustomAgentModal.css";
import { createCustomAgentApi, type CustomAgentItem } from "../api/client";
import { useLang } from "../lib/langContext";

const NAME_MAX = 60;
const INSTRUCTIONS_MAX = 2000;

interface CustomAgentModalProps {
  getToken: () => Promise<string | null>;
  onClose: () => void;
  onSaved: (agent: CustomAgentItem) => void;
}

// कस्टम एजेंट बनाने का फ़ॉर्म: नाम + निर्देश. प्लान की सीमा सर्वर पर लागू होती है, यहाँ उसका संदेश दिखता है.
export function CustomAgentModal({ getToken, onClose, onSaved }: CustomAgentModalProps) {
  const { lang } = useLang();
  const [name, setName] = useState("");
  const [instructions, setInstructions] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const en = lang === "en";

  async function save() {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      const token = await getToken();
      if (!token) {
        setError(en ? "Please log in first." : "पहले लॉगिन करें।");
        return;
      }
      const { agent } = await createCustomAgentApi(token, name, instructions);
      onSaved(agent);
      onClose();
    } catch (err) {
      setError(err instanceof Error && err.message ? err.message : en ? "Could not save the agent." : "एजेंट सेव नहीं हो पाया।");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="custom-agent-backdrop" role="dialog" aria-modal="true" aria-labelledby="custom-agent-title">
      <div className="custom-agent-sheet">
        <h2 id="custom-agent-title">{en ? "Create custom agent" : "कस्टम एजेंट बनाएँ"}</h2>
        <label className="custom-agent-field">
          <span>{en ? "Agent name" : "एजेंट का नाम"}</span>
          <input
            value={name}
            maxLength={NAME_MAX}
            onChange={(e) => setName(e.target.value)}
            placeholder={en ? "e.g. Shop listing helper" : "जैसे: दुकान लिस्टिंग सहायक"}
          />
        </label>
        <label className="custom-agent-field">
          <span>{en ? "Instructions" : "निर्देश"}</span>
          <textarea
            value={instructions}
            maxLength={INSTRUCTIONS_MAX}
            rows={6}
            onChange={(e) => setInstructions(e.target.value)}
            placeholder={en ? "How should this agent behave and answer?" : "यह एजेंट किस तरह काम करे और जवाब कैसे दे?"}
          />
          <small>
            {instructions.length}/{INSTRUCTIONS_MAX}
          </small>
        </label>
        {error && <p className="custom-agent-error" role="alert">{error}</p>}
        <div className="custom-agent-actions">
          <button type="button" className="custom-agent-cancel" onClick={onClose} disabled={busy}>
            {en ? "Cancel" : "रद्द करें"}
          </button>
          <button type="button" className="custom-agent-save" onClick={save} disabled={busy || name.trim().length === 0}>
            {busy ? (en ? "Saving…" : "सेव हो रहा है…") : en ? "Save agent" : "एजेंट सेव करें"}
          </button>
        </div>
      </div>
    </div>
  );
}
