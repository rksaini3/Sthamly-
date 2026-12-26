// Sthamly AI web: onboarding ka logic. Registration ke baad ek baar role aur bhasha puchi jaati hai.
// Server (profiles.role, profiles.lang_choice, profiles.onboarded) hi source hai. Local prefs sirf cache hain.

import { LANG_CHOICE_KEY, isLangChoice, type LangChoice } from "./lang";

export interface ServerChoices {
  onboarded: boolean;
  role: string | null;
  lang_choice: string;
}

// Jis user ka onboarding pehle ho chuka hai (ya purana user hai), use dobara nahi puchte.
// Sirf explicit false par onboarding. Agar server purana jawab de (field nahi), to user ko rokte nahi.
export function needsOnboarding(server: ServerChoices): boolean {
  return server.onboarded === false;
}

// Server ki bhasha is browser mein tab lagu ho jab koi chunav save na ho (LANG_CHOICE_KEY khaali).
// Local chunav hamesha server se upar rehta hai, taaki Settings ka badlav na ghate.
export function mergeServerChoices(
  server: ServerChoices,
  local: { hasLangChoice: boolean },
): { lang: LangChoice | null } {
  const lang = !local.hasLangChoice && isLangChoice(server.lang_choice) ? server.lang_choice : null;
  return { lang };
}

// Auto ke liye server par bhasha "hi" (DEFAULT_AUTO_LANG). Explicit chunav wahi bhasha hai.
export function serverLanguageFor(choice: LangChoice): "hi" | "en" {
  return choice === "auto" ? "hi" : choice;
}

export function hasStoredLangChoice(): boolean {
  try {
    return window.localStorage.getItem(LANG_CHOICE_KEY) !== null;
  } catch {
    return false;
  }
}
