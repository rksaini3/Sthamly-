// Sthamly AI web: "एक्सपर्ट चुनें" bottom sheet. 3 se 5 cards, fir consent, fir call ya WhatsApp.
// Data baahar se aata hai (backend abhi nahi hai): isliye yahan koi sample data nahi.
// Consent ka vaada: baatcheet ka saar sirf chune gaye expert ko jaata hai, kisi aur ko nahi.

import { useEffect, useRef, useState } from "react";

export interface Expert {
  id: string;
  name: string;
  photoUrl?: string;
  verified: boolean;
  specialty: string;
  rating: number;
  ratingCount: number;
  avgReplyMinutes: number;
  feeEstimate: string;
}

export type ContactChannel = "call" | "whatsapp";

interface ExpertSheetProps {
  open: boolean;
  experts: Expert[];
  onClose: () => void;
  onConfirm: (chosen: Expert[], channel: ContactChannel) => void;
}

const MAX_PICK = 3;

export function ExpertSheet({ open, experts, onClose, onConfirm }: ExpertSheetProps) {
  const [picked, setPicked] = useState<string[]>([]);
  const [step, setStep] = useState<"pick" | "consent">("pick");
  const [agreed, setAgreed] = useState(false);
  const sheetRef = useRef<HTMLDivElement | null>(null);

  // Band hote hi reset, aur khulte hi sheet par focus (screen reader ke liye).
  useEffect(() => {
    if (!open) return;
    setPicked([]);
    setStep("pick");
    setAgreed(false);
    sheetRef.current?.focus();
  }, [open]);

  useEffect(() => {
    if (!open) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  const chosen = experts.filter((e) => picked.includes(e.id));

  function toggle(id: string) {
    setPicked((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= MAX_PICK) return prev;
      return [...prev, id];
    });
  }

  return (
    <div className="expert-scrim" onClick={onClose}>
      <div
        ref={sheetRef}
        className="expert-sheet"
        role="dialog"
        aria-modal="true"
        aria-labelledby="expert-sheet-title"
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="expert-grab" aria-hidden="true" />
        <h2 id="expert-sheet-title" className="expert-title">
          {step === "pick" ? "एक्सपर्ट चुनें" : "सहमति"}
        </h2>

        {step === "pick" && (
          <>
            <p className="muted small">{MAX_PICK} तक चुन सकते हैं।</p>
            <ul className="expert-list">
              {experts.map((ex) => {
                const on = picked.includes(ex.id);
                return (
                  <li key={ex.id}>
                    <button
                      type="button"
                      className={on ? "expert-card expert-card-on" : "expert-card"}
                      role="checkbox"
                      aria-checked={on}
                      onClick={() => toggle(ex.id)}
                    >
                      <span className="expert-avatar" aria-hidden="true">
                        {ex.photoUrl ? <img src={ex.photoUrl} alt="" /> : ex.name.charAt(0)}
                      </span>
                      <span className="expert-info">
                        <span className="expert-name">
                          {ex.name}
                          {ex.verified && <span className="expert-verified"> ✔ सत्यापित</span>}
                        </span>
                        <span className="muted small">{ex.specialty}</span>
                        <span className="small">
                          ★ {ex.rating.toFixed(1)} ({ex.ratingCount}) · जवाब लगभग {ex.avgReplyMinutes} मिनट में
                        </span>
                        <span className="small">अनुमानित फ़ीस: {ex.feeEstimate}</span>
                      </span>
                      <span className="expert-check" aria-hidden="true">
                        {on ? "चुना गया" : "चुनें"}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
            <div className="expert-actions">
              <button type="button" className="btn-ghost" onClick={onClose}>
                बंद करें
              </button>
              <button
                type="button"
                className="btn-primary"
                disabled={chosen.length === 0}
                onClick={() => setStep("consent")}
              >
                इन्हें चुनें
              </button>
            </div>
          </>
        )}

        {step === "consent" && (
          <>
            <p>आपकी बातचीत का सार सिर्फ़ इन्हीं को भेजा जाएगा।</p>
            <p className="muted small">
              चुने गए: {chosen.map((c) => c.name).join(", ")}। किसी और को कुछ नहीं जाएगा।
            </p>
            <label className="expert-consent">
              <input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} />
              <span>मैं सहमत हूँ</span>
            </label>
            <div className="expert-actions">
              <button type="button" className="btn-ghost" onClick={() => setStep("pick")}>
                वापस
              </button>
              <button
                type="button"
                className="btn-primary"
                disabled={!agreed}
                onClick={() => onConfirm(chosen, "call")}
              >
                कॉल करें
              </button>
              <button
                type="button"
                className="btn-primary"
                disabled={!agreed}
                onClick={() => onConfirm(chosen, "whatsapp")}
              >
                WhatsApp पर
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
