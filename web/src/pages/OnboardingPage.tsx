// Sthamly AI web: registration ke baad ek baar role aur bhasha. Chunav server par save hota hai,
// aur is browser mein bhi, taaki agle chat mein phir na puchna pade.

import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { updateProfile } from "../api/client";
import { useAuth } from "../auth/AuthProvider";
import { ONBOARD_ROLES, serverLanguageFor, type OnboardRole } from "../lib/onboarding";
import { readPrefs, writePrefs, type PickableRole } from "../lib/prefs";
import { useLang } from "../lib/langContext";
import type { LangChoice } from "../lib/lang";
import type { SupportedLanguage } from "../lib/languages";
import "./OnboardingPage.css";

type L = Record<SupportedLanguage, string>;

const ROLE_LABEL: Record<OnboardRole, L> = {
  seller: { hi: "बिज़नेस / दुकान", hinglish: "Business / Dukan", en: "Business / Shop" },
  financial: { hi: "फाइनेंस", hinglish: "Finance", en: "Finance" },
  creator: { hi: "क्रिएटर", hinglish: "Creator", en: "Creator" },
  study: { hi: "स्टूडेंट", hinglish: "Student", en: "Student" },
};

const LANG_LABEL: Record<LangChoice, L> = {
  auto: { hi: "अपने आप", hinglish: "Auto", en: "Auto" },
  hi: { hi: "हिन्दी", hinglish: "Hindi", en: "Hindi" },
  hinglish: { hi: "Hinglish", hinglish: "Hinglish", en: "Hinglish" },
  en: { hi: "English", hinglish: "English", en: "English" },
};

const LANG_ORDER: LangChoice[] = ["auto", "hi", "hinglish", "en"];

const TEXT: L = {
  hi: "आप अपना काम और भाषा चुनें। इसे बाद में Settings से बदल सकते हैं।",
  hinglish: "Apna kaam aur bhasha chunein. Baad mein Settings se badal sakte hain.",
  en: "Choose your work and language. You can change them later in Settings.",
};
const ROLE_TITLE: L = { hi: "आपका काम", hinglish: "Aapka kaam", en: "Your work" };
const LANG_TITLE: L = { hi: "भाषा", hinglish: "Bhasha", en: "Language" };
const START: L = { hi: "शुरू करें", hinglish: "Shuru karein", en: "Get started" };
const SAVING: L = { hi: "सेव हो रहा है…", hinglish: "Save ho raha hai…", en: "Saving…" };
const FAILED: L = {
  hi: "सेव नहीं हो पाया। दोबारा कोशिश करें।",
  hinglish: "Save nahi ho paaya. Dobara koshish karein.",
  en: "Could not save. Please try again.",
};

export function OnboardingPage() {
  const { lang, setChoice } = useLang();
  const { getSessionTokens } = useAuth();
  const navigate = useNavigate();
  const [role, setRole] = useState<OnboardRole | null>(null);
  const [choice, setLocalChoice] = useState<LangChoice>("auto");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleStart(): Promise<void> {
    if (!role || busy) return;
    setBusy(true);
    setError(null);
    try {
      const tokens = await getSessionTokens();
      if (!tokens) throw new Error("no session");
      await updateProfile(tokens.access_token, {
        role,
        lang_choice: choice,
        language: serverLanguageFor(choice),
        onboarded: true,
      });

      // Is browser mein bhi wahi chunav, taaki chat turant sahi bhasha aur rol dikhaye.
      const prefs = readPrefs();
      const roles = [role, ...prefs.roles.filter((r) => r !== role)].slice(0, 4) as PickableRole[];
      writePrefs({ ...prefs, roles, lastRole: role });
      setChoice(choice);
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

        <section aria-labelledby="onb-role">
          <h2 id="onb-role" className="onb-label">{ROLE_TITLE[lang]}</h2>
          <div className="onb-options" role="radiogroup" aria-label={ROLE_TITLE[lang]}>
            {ONBOARD_ROLES.map((r) => (
              <button
                key={r}
                type="button"
                role="radio"
                aria-checked={role === r}
                className={role === r ? "onb-chip onb-chip-on" : "onb-chip"}
                onClick={() => setRole(r)}
              >
                {ROLE_LABEL[r][lang]}
              </button>
            ))}
          </div>
        </section>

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

        <button type="button" className="onb-start" disabled={!role || busy} onClick={() => void handleStart()}>
          {busy ? SAVING[lang] : START[lang]}
        </button>
      </div>
    </main>
  );
}
