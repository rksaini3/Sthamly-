// Sthamly web: naya Agent Room banane ka chhota form (vishay + kaunsa agent). Style CustomAgentModal wali.
import { useState } from "react";
import "./CustomAgentModal.css";
import { createRoomApi, type CustomAgentItem } from "../api/client";

type Props = {
  agents: CustomAgentItem[];
  getToken: () => Promise<string | null>;
  onClose: () => void;
  onCreated: (code: string) => void;
};

const TOPIC_MAX = 300;

export function CreateRoomModal({ agents, getToken, onClose, onCreated }: Props) {
  const [topic, setTopic] = useState("");
  const [agentId, setAgentId] = useState<string>("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function create() {
    if (busy || topic.trim().length === 0) return;
    setBusy(true);
    setError(null);
    try {
      const token = await getToken();
      if (!token) throw new Error("पहले लॉगिन करें।");
      const res = await createRoomApi(token, topic.trim(), agentId || null);
      onCreated(res.code);
    } catch (err) {
      setError(err instanceof Error && err.message ? err.message : "रूम नहीं बन पाया।");
      setBusy(false);
    }
  }

  return (
    <div className="custom-agent-backdrop" role="dialog" aria-modal="true" aria-labelledby="create-room-title">
      <div className="custom-agent-sheet">
        <h2 id="create-room-title">एजेंट रूम बनाएँ</h2>
        <p className="custom-agent-hint">
          अपना एजेंट लेकर एक विषय पर चर्चा शुरू करें, फिर लिंक दोस्तों को भेजें। वे अपने एजेंट के साथ जुड़ेंगे।
        </p>
        <label className="custom-agent-field">
          <span>चर्चा का विषय</span>
          <textarea
            value={topic}
            maxLength={TOPIC_MAX}
            rows={3}
            onChange={(e) => setTopic(e.target.value)}
            placeholder="जैसे: क्या मुझे अभी Reliance के शेयर खरीदने चाहिए?"
          />
        </label>
        <label className="custom-agent-field">
          <span>मेरा एजेंट</span>
          <select value={agentId} onChange={(e) => setAgentId(e.target.value)}>
            <option value="">सामान्य</option>
            {agents.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
          </select>
        </label>
        {error && <p className="custom-agent-error" role="alert">{error}</p>}
        <div className="custom-agent-actions">
          <button type="button" className="custom-agent-cancel" onClick={onClose} disabled={busy}>
            रद्द करें
          </button>
          <button type="button" className="custom-agent-save" onClick={() => void create()} disabled={busy || topic.trim().length === 0}>
            {busy ? "बन रहा है…" : "रूम बनाएँ"}
          </button>
        </div>
      </div>
    </div>
  );
}
