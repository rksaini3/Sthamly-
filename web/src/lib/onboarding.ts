// Sthamly AI web: onboarding ka logic. Registration ke baad ek baar role aur bhasha puchi jaati hai.
// Server (profiles.role, profiles.lang_choice, profiles.onboarded) hi source hai. Local prefs sirf cache hain.

import { MAX_PICKED_ROLES, type PickableRole, type Prefs } from "./prefs";
import { LANG_CHOICE_KEY, isLangChoice, type LangChoice } from "./lang";

export const ONBOARD_ROLES = ["seller", "financial", "creator", "study"] as const;
export type OnboardRole = (typeof ONBOARD_ROLES)[number];

export interface ServerChoices {
  onboarded: boolean;
  role: string | null;
  lang_choice: string;
}

export function isOnboardRole(value: unknown): value is OnboardRole {
  return typeof value === "string" && (ONBOARD_ROLES as readonly string[]).includes(value);
}

// Jis user ka onboarding pehle ho chuka hai (ya purana user hai), use dobara nahi puchte.
// Sirf explicit false par onboarding. Agar server purana jawab de (field nahi), to user ko rokte nahi.
export function needsOnboarding(server: ServerChoices): boolean {
  return server.onboarded === false;
}

// Chosen role ko pehle rakhte hain, baaki pehle wale roles ke saath (max 4).
export function pickRoleFirst(prefs: Prefs, role: OnboardRole): Prefs {
  const roles = [role, ...prefs.roles.filter((r) => r !== role)].slice(0, MAX_PICKED_ROLES) as PickableRole[];
  return { ...prefs, roles, lastRole: role };
}

// Server ki pasand is browser mein kab lagu ho:
// - role: sirf tab jab is browser mein koi lastRole nahi (naya device ya cleared storage).
// - bhasha: sirf tab jab is browser mein koi chunav save nahi (LANG_CHOICE_KEY khaali).
// Local chunav hamesha server se upar rehta hai, taaki Settings ka badlav na ghate.
export function mergeServerChoices(
  server: ServerChoices,
  local: { prefs: Prefs; hasLangChoice: boolean },
): { prefs: Prefs | null; lang: LangChoice | null } {
  const prefs = isOnboardRole(server.role) && local.prefs.lastRole === null
    ? pickRoleFirst(local.prefs, server.role)
    : null;
  const lang = !local.hasLangChoice && isLangChoice(server.lang_choice) ? server.lang_choice : null;
  return { prefs, lang };
}

// Auto ke liye server par bhasha "hi" (DEFAULT_AUTO_LANG). Explicit chunav wahi bhasha hai.
export function serverLanguageFor(choice: LangChoice): "hi" | "hinglish" | "en" {
  return choice === "auto" ? "hi" : choice;
}

export function hasStoredLangChoice(): boolean {
  try {
    return window.localStorage.getItem(LANG_CHOICE_KEY) !== null;
  } catch {
    return false;
  }
}
