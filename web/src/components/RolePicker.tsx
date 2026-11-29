// Sthamly AI web: "रोल चुनें" ki sheet. User apne kaam ke 1 se 4 rol chunta hai.
// Chune hue rol hi composer ke upar tabs mein dikhte hain. Sheet bahar dabane par band hoti hai bina save kiye.

import { useState } from "react";
import { HOME_CATEGORIES } from "../lib/homeTools";
import { useLang } from "../lib/langContext";
import { MAX_PICKED_ROLES, type PickableRole } from "../lib/prefs";
import "./RolePicker.css";

interface RolePickerProps {
  selected: PickableRole[];
  onSave: (roles: PickableRole[]) => void;
  onClose: () => void;
}

const TITLE = { hi: "रोल चुनें", hinglish: "Rol chunein", en: "Choose roles" } as const;
const SUB = {
  hi: "अपने काम के 1 से 4 रोल चुनें। वही नीचे टैब में दिखेंगे।",
  hinglish: "Apne kaam ke 1 se 4 rol chunein. Wahi neeche tab mein dikhenge.",
  en: "Pick 1 to 4 roles for your work. Only these show as tabs.",
} as const;
const COUNT = { hi: "चुने गए", hinglish: "chune gaye", en: "selected" } as const;
const CLOSE = { hi: "बंद करें", hinglish: "Band karein", en: "Close" } as const;
const SAVE = { hi: "सेव करें", hinglish: "Save karein", en: "Save" } as const;

export function RolePicker({ selected, onSave, onClose }: RolePickerProps) {
  const { lang } = useLang();
  const [picked, setPicked] = useState<PickableRole[]>(selected);

  // "voice" ka tab alag flag se chalta hai, isliye yahan sirf rol.
  const roles = HOME_CATEGORIES.filter((cat) => cat.id !== "voice");

  function toggle(id: PickableRole): void {
    setPicked((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= MAX_PICKED_ROLES) return prev;
      return [...prev, id];
    });
  }

  return (
    <div className="rp-backdrop" onClick={onClose}>
      <div
        className="rp-sheet"
        role="dialog"
        aria-modal="true"
        aria-label={TITLE[lang]}
        onClick={(e) => e.stopPropagation()}
      >
        <h2 className="rp-title">{TITLE[lang]}</h2>
        <p className="rp-sub">{SUB[lang]}</p>

        <ul className="rp-list">
          {roles.map((cat) => {
            const id = cat.id as PickableRole;
            const on = picked.includes(id);
            const full = !on && picked.length >= MAX_PICKED_ROLES;
            return (
              <li key={cat.id}>
                <button
                  type="button"
                  className={on ? "rp-item rp-item-on" : "rp-item"}
                  aria-pressed={on}
                  disabled={full}
                  onClick={() => toggle(id)}
                >
                  {cat.label[lang]}
                </button>
              </li>
            );
          })}
        </ul>

        <p className="rp-count">
          {picked.length} / {MAX_PICKED_ROLES} {COUNT[lang]}
        </p>

        <div className="rp-actions">
          <button type="button" className="rp-cancel" onClick={onClose}>
            {CLOSE[lang]}
          </button>
          <button
            type="button"
            className="rp-save"
            disabled={picked.length === 0}
            onClick={() => onSave(picked)}
          >
            {SAVE[lang]}
          </button>
        </div>
      </div>
    </div>
  );
}
