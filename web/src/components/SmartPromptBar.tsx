// Sthamly web: category ke Smart Prompts (chips). Chip dabane par sawal chat mein jaata hai.
// Pin, hatao, aur "+ नया जोड़ें". Data phone par (localStorage) hai.
import { useState } from "react";
import { loadStore, removePrompt, saveStore, togglePin, type SmartStore } from "../lib/smartPrompts";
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
  const list = store[category] ?? [];

  function commit(next: SmartStore) {
    setStore(next);
    saveStore(storeKey(userId), next);
  }

  // Auto (dohraye sawal se bane) shortcut ab nahi dikhte: sirf user ke khud jode prompt dikhte hain.
  const shown = list.filter((p) => !p.auto);
  // Khaali ho to kuch nahi dikhta.
  if (shown.length === 0) return null;

  return (
    <div className="spb" aria-label="मेरे शॉर्टकट">
      <ul className="spb-list">
        {shown.map((p) => (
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
    </div>
  );
}
