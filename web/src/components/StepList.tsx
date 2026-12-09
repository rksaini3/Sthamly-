// Sthamly AI web: kaam ke steps ki live list (⏳ chal raha, ✅ tayyar, ❌ nahi bana).
import type { ChatStep } from "../lib/chatSteps";
import type { SupportedLanguage } from "../lib/languages";
import "./ChatPolish.css";

const LABEL: Record<ChatStep["phase"], Record<SupportedLanguage, string>> = {
  start: { hi: "बन रहा है…", hinglish: "Ban raha hai…", en: "In progress…" },
  done: { hi: "तैयार", hinglish: "Tayyar", en: "Ready" },
  failed: { hi: "नहीं बन सका", hinglish: "Nahi ban saka", en: "Could not finish" },
};

const ICON: Record<ChatStep["phase"], string> = { start: "⏳", done: "✅", failed: "❌" };

export function StepList({ steps, lang }: { steps: readonly ChatStep[]; lang: SupportedLanguage }) {
  return (
    <ol className="step-list" aria-live="polite">
      {steps.map((s) => (
        <li key={s.idx} className={`step-item step-${s.phase}`}>
          <span className="step-icon" aria-hidden="true">{ICON[s.phase]}</span>
          <span className="step-text">
            <span className="step-title">{s.title}</span>
            <span className="step-label">{LABEL[s.phase][lang]}</span>
          </span>
        </li>
      ))}
    </ol>
  );
}
