// Sthamly web: category ke Smart Prompts (chips). Chip dabane par sawal chat mein jaata hai.
// Pin, hatao, aur "+ नया जोड़ें". Data phone par (localStorage) hai.
import { useState } from "react";
import {
  addCustom,
  loadStore,
  MAX_PER_CATEGORY,
  removePrompt,
  saveStore,
  togglePin,
  type SmartStore,
} from "../lib/smartPrompts";
import "./SmartPromptBar.css";

interface Props {
  userId: string;
  category: string;
  onSend: (text: string) => void;
}

function storeKey(userId: string): string {
  return `sthamly.smartPrompts.${userId}`;
}

export function SmartPromptBar({ userId, category, onSend }: Props) {
  const [store, setStore] = useState<SmartStore>(() => loadStore(storeKey(userId)));
  const [adding, setAdding] = useState(false);
  const [draft, setDraft] = useState("");
  const [error, setError] = useState<string | null>(null);
  const list = store[category] ?? [];

  function commit(next: SmartStore) {
    setStore(next);
    saveStore(storeKey(userId), next);
  }

  function onAdd() {
    const id = crypto.randomUUID();
    const res = addCustom(store, category, draft, id);
    if (res.error) {
      setError(res.error);
      return;
    }
    commit(res.store);
    setDraft("");
    setError(null);
    setAdding(false);
  }

  if (list.length === 0 && !adding) {
    return (
      <div className="spb">
        <button type="button" className="spb-add" onClick={() => setAdding(true)}>+ नया जोड़ें</button>
      </div>
    );
  }

  return (
    <div className="spb" aria-label="मेरे शॉर्टकट">
      <ul className="spb-list">
        {list.map((p) => (
          <li key={p.id} className={p.pinned ? "spb-item spb-pinned" : "spb-item"}>
            <button type="button" className="spb-chip" onClick={() => onSend(p.text)}>
              {p.pinned && <span aria-hidden="true">📌 </span>}
              {p.text}
            </button>
            <button type="button" className="spb-icon" aria-label={p.pinned ? "पिन हटाएँ" : "पिन करें"} onClick={() => commit(togglePin(store, category, p.id))}>
              {p.pinned ? "●" : "○"}
            </button>
            <button type="button" className="spb-icon" aria-label="हटाएँ" onClick={() => commit(removePrompt(store, category, p.id))}>✕</button>
          </li>
        ))}
      </ul>
      {adding ? (
        <div className="spb-form">
          <input
            value={draft}
            maxLength={300}
            placeholder="जैसे: मेरी दुकान का आज का ऑफ़र लिखो"
            aria-label="नया शॉर्टकट"
            onChange={(e) => setDraft(e.target.value)}
          />
          <button type="button" className="spb-add" onClick={onAdd}>सेव करें</button>
          <button type="button" className="spb-icon" onClick={() => { setAdding(false); setError(null); }}>रद्द</button>
        </div>
      ) : list.length < MAX_PER_CATEGORY ? (
        <button type="button" className="spb-add" onClick={() => setAdding(true)}>+ नया जोड़ें</button>
      ) : (
        <p className="spb-note">हर श्रेणी में {MAX_PER_CATEGORY} शॉर्टकट हो सकते हैं।</p>
      )}
      {error && <p className="spb-error" role="alert">{error}</p>}
    </div>
  );
}
