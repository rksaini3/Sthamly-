// Sthamly AI web: "काम पूरा हुआ" panel. "आपका काम तैयार है" wale jawab ke upar dikhta hai।
// Card sirf user ke "कार्ड बनाएँ" tap par banta hai।

import { useState } from "react";
import { cardableItems, parseCompletion } from "../lib/achievementCard";
import { AchievementCardSheet } from "./AchievementCardSheet";
import "./TaskCompletedPanel.css";

export function TaskCompletedPanel({ text }: { text: string }) {
  const [open, setOpen] = useState(false);
  const parsed = parseCompletion(text);
  const items = parsed ? cardableItems(parsed) : [];
  if (items.length === 0) return null;

  return (
    <section className="tc-panel" aria-label="काम पूरा हुआ">
      <div className="tc-head">
        <span className="tc-check" aria-hidden="true">✓</span>
        <div>
          <h3>काम सफलतापूर्वक पूरा हुआ!</h3>
          <p className="tc-sub">Task Completed Successfully!</p>
        </div>
      </div>
      <p className="tc-text">अपनी उपलब्धि शेयर करने के लिए कार्ड बनाएँ।</p>
      <button type="button" className="tc-btn" onClick={() => setOpen(true)}>
        कार्ड बनाएँ
      </button>
      {open && <AchievementCardSheet items={items} onClose={() => setOpen(false)} />}
    </section>
  );
}
