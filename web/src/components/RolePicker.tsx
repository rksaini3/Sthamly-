// Sthamly AI web: "रोल चुनें" ki sheet. Onboarding mein ek rol (single), baad mein "+ रोल" se 1 se 4 rol.
// Chune hue rol hi composer ke upar tabs mein dikhte hain. Sheet bahar dabane par band hoti hai bina save kiye.

import { useState } from "react";
import { HOME_CATEGORIES } from "../lib/homeTools";
import { HIDDEN_ROLES } from "../lib/prefs";
import { useLang } from "../lib/langContext";
import { MAX_PICKED_ROLES, type PickableRole } from "../lib/prefs";
import "./RolePicker.css";

interface RolePickerProps {
  selected: PickableRole[];
  // Onboarding: sirf ek rol chuna jaata hai.
  single?: boolean;
  onSave: (roles: PickableRole[]) => void;
  onClose: () => void;
}

const TITLE = { hi: "श्रेणी चुनें", hinglish: "Shreni chunein", en: "Choose categories" } as const;
const SUB = {
  hi: "अपने काम की 1 से 4 श्रेणियाँ चुनें। वही ऊपर टैब में दिखेंगी।",
  hinglish: "Apne kaam ke 1 se 4 rol chunein. Wahi upar tab mein dikhenge.",
  en: "Pick 1 to 4 roles for your work. Only these show as tabs.",
} as const;
const SUB_SINGLE = {
  hi: "अपना मुख्य काम चुनें। बाद में और श्रेणियाँ जोड़ सकते हैं।",
  hinglish: "Apna mukhya kaam chunein. Baad mein aur rol jod sakte hain.",
  en: "Pick your main work. You can add more roles later.",
} as const;
const COUNT = { hi: "चुने गए", hinglish: "chune gaye", en: "selected" } as const;
const CLOSE = { hi: "बंद करें", hinglish: "Band karein", en: "Close" } as const;
const SAVE = { hi: "सेव करें", hinglish: "Save karein", en: "Save" } as const;

export function RolePicker({ selected, single = false, onSave, onClose }: RolePickerProps) {
  const { lang } = useLang();
  const [picked, setPicked] = useState<PickableRole[]>(selected);

  // "voice" ka tab alag flag se chalta hai, isliye yahan sirf rol.
  const roles = HOME_CATEGORIES.filter((cat) => cat.id !== "voice" && !HIDDEN_ROLES.includes(cat.id as PickableRole));

  function toggle(id: PickableRole): void {
    if (single) {
      setPicked([id]);
      return;
    }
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
        <p className="rp-sub">{single ? SUB_SINGLE[lang] : SUB[lang]}</p>

        <ul className="rp-list">
          {roles.map((cat) => {
            const id = cat.id as PickableRole;
            const on = picked.includes(id);
            const full = !single && !on && picked.length >= MAX_PICKED_ROLES;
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

        {!single && (
          <p className="rp-count">
            {picked.length} / {MAX_PICKED_ROLES} {COUNT[lang]}
          </p>
        )}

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
