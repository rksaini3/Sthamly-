// Sthamly AI web: registration ke baad ek baar bhasha. Chunav server par save hota hai,
// aur is browser mein bhi, taaki agle chat mein phir na puchna pade.

import { track } from "../lib/analytics";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { updateProfile } from "../api/client";
import { useAuth } from "../auth/AuthProvider";
import { serverLanguageFor } from "../lib/onboarding";
import { useLang } from "../lib/langContext";
import type { LangChoice } from "../lib/lang";
import type { SupportedLanguage } from "../lib/languages";
import "./OnboardingPage.css";

type L = Record<SupportedLanguage, string>;

const LANG_LABEL: Record<LangChoice, L> = {
  auto: { hi: "अपने आप", en: "Auto" },
  hi: { hi: "हिन्दी", en: "Hindi" },
  en: { hi: "English", en: "English" },
};

const LANG_ORDER: LangChoice[] = ["auto", "hi", "en"];

const TEXT: L = {
  hi: "अपनी भाषा चुनें। इसे बाद में Settings से बदल सकते हैं।",
  en: "Choose your language. You can change it later in Settings.",
};
const LANG_TITLE: L = { hi: "भाषा", en: "Language" };
const START: L = { hi: "शुरू करें", en: "Get started" };
const SAVING: L = { hi: "सेव हो रहा है…", en: "Saving…" };
const FAILED: L = {
  hi: "सेव नहीं हो पाया। दोबारा कोशिश करें।",
  en: "Could not save. Please try again.",
};

export function OnboardingPage() {
  const { lang, setChoice } = useLang();
  const { getSessionTokens } = useAuth();
  const navigate = useNavigate();
  const [choice, setLocalChoice] = useState<LangChoice>("auto");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleStart(): Promise<void> {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      const tokens = await getSessionTokens();
      if (!tokens) throw new Error("no session");
      await updateProfile(tokens.access_token, {
        lang_choice: choice,
        language: serverLanguageFor(choice),
        onboarded: true,
      });

      // Is browser mein bhi wahi chunav, taaki chat turant sahi bhasha dikhaye.
      setChoice(choice);
      // Onboarding poora = naya account pakka (sign_up).
      track("sign_up");
      navigate("/chat", { replace: true });
    } catch {
      setError(FAILED[lang]);
      setBusy(false);
    }
  }

  return (
    <main className="onb">
      <div className="onb-card">
        <h1 className="onb-title">{lang === "en" ? "Welcome to Sthamly" : "Sthamly में आपका स्वागत है"}</h1>
        <p className="onb-sub">{TEXT[lang]}</p>

        <section aria-labelledby="onb-lang">
          <h2 id="onb-lang" className="onb-label">{LANG_TITLE[lang]}</h2>
          <div className="onb-options" role="radiogroup" aria-label={LANG_TITLE[lang]}>
            {LANG_ORDER.map((c) => (
              <button
                key={c}
                type="button"
                role="radio"
                aria-checked={choice === c}
                className={choice === c ? "onb-chip onb-chip-on" : "onb-chip"}
                onClick={() => setLocalChoice(c)}
              >
                {LANG_LABEL[c][lang]}
              </button>
            ))}
          </div>
        </section>

        {error && <p className="onb-error" role="alert">{error}</p>}

        <button type="button" className="onb-start" disabled={busy} onClick={() => void handleStart()}>
          {busy ? SAVING[lang] : START[lang]}
        </button>
      </div>
    </main>
  );
}
