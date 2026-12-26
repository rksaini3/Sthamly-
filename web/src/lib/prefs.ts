// Sthamly AI web: user ki pasand: role (user ya partner), akshar ka aakar, theme aur chune hue rol.
// Partner mode alag rang mein dikhta hai, taaki partner galti se user mode mein na chala jaaye.
// Document par data-role, data-text-size aur data-theme lagte hain. access.css aur themes.css unhe padhte hain.

import { browserStore, type KeyValueStore } from "./storage";

export type UserRole = "user" | "partner";
export type TextSize = "normal" | "large" | "xlarge";
// dark: default. light: halka. system: phone ki setting ke hisaab se. eye_care: aankhon ke liye garam rang.
export type ThemeChoice = "dark" | "light" | "system" | "eye_care";

// User jo rol (tab) chun sakta hai. "voice" yahan nahi, wo flag se chalta hai.
// developer aur research abhi picker mein hain, default mein nahi. API baad mein jodenge.
export const PICKABLE_ROLES = ["seller", "financial", "general", "shop", "creator", "study", "tutor", "legal", "govt", "developer", "research", "writer"] as const;
export type PickableRole = (typeof PICKABLE_ROLES)[number];
// Launch ke liye abhi ye rol onboarding aur "+ रोल" mein nahi dikhte. Code mein hain; wapas kholne ke liye yahan se hatao.
// Launch scope: बिज़नेस (seller), वित्त (financial), पढ़ाई (study), क्रिएटर (creator). Baaki chhupe hain.
export const LAUNCH_ROLE_LIST: readonly PickableRole[] = ["general", "seller", "financial", "creator", "study"];
export const HIDDEN_ROLES: readonly PickableRole[] = PICKABLE_ROLES.filter((r) => !LAUNCH_ROLE_LIST.includes(r));
// Jo rol abhi user ko dikhte hain.
export const LAUNCH_ROLES = PICKABLE_ROLES.filter((r) => !HIDDEN_ROLES.includes(r));
export const MAX_PICKED_ROLES = 4;
// Naya user onboarding mein ek hi rol chunta hai. Pehla rol yahi hai, baaki rol "+ रोल" se jodte hain.
export const DEFAULT_ROLES: PickableRole[] = ["general"];

export interface Prefs {
  role: UserRole;
  textSize: TextSize;
  theme: ThemeChoice;
  roles: PickableRole[];
  // Akhri chuna hua rol: agli baar wahi khulega, dobara chunna nahi padta.
  lastRole: PickableRole | null;
  // Tutor mode (settings ka mode, dark/light jaisa): on ho to chat college tutor ki tarah chalti hai।
  tutorMode: boolean;
  // Home par khabren dikhani hain ya nahi (default: dikhao).
  showNews: boolean;
}

export const PREFS_KEY = "sthamly_prefs_v1";
export const DEFAULT_PREFS: Prefs = { role: "user", textSize: "normal", theme: "dark", roles: [...DEFAULT_ROLES], lastRole: null, tutorMode: false, showNews: true };

function isTheme(value: unknown): value is ThemeChoice {
  return value === "dark" || value === "light" || value === "system" || value === "eye_care";
}

// Sirf sahi rol, bina dohraaye, zyada se zyada MAX_PICKED_ROLES. Kuch sahi na mile to default.
function parseRoles(value: unknown): PickableRole[] {
  if (!Array.isArray(value)) return [...DEFAULT_ROLES];
  const out: PickableRole[] = [];
  for (const item of value) {
    if ((LAUNCH_ROLES as readonly unknown[]).includes(item) && !out.includes(item as PickableRole)) {
      out.push(item as PickableRole);
    }
    if (out.length >= MAX_PICKED_ROLES) break;
  }
  return out.length > 0 ? out : [...DEFAULT_ROLES];
}

export function parsePrefs(raw: string | null): Prefs {
  if (raw === null) return { ...DEFAULT_PREFS, roles: [...DEFAULT_ROLES] };
  try {
    const v = JSON.parse(raw) as Partial<Record<keyof Prefs, unknown>>;
    const last: unknown = v.lastRole;
    return {
      role: v.role === "partner" ? "partner" : "user",
      textSize: v.textSize === "large" || v.textSize === "xlarge" ? v.textSize : "normal",
      theme: isTheme(v.theme) ? v.theme : DEFAULT_PREFS.theme,
      roles: parseRoles(v.roles),
      lastRole: isPickable(last) ? last : null,
      tutorMode: v.tutorMode === true,
      showNews: v.showNews !== false,
    };
  } catch {
    return { ...DEFAULT_PREFS, roles: [...DEFAULT_ROLES] };
  }
}

function isPickable(value: unknown): value is PickableRole {
  return (LAUNCH_ROLES as readonly unknown[]).includes(value);
}

// Shuruaat mein kaun sa rol khule: akhri chuna hua (agar abhi bhi chune hue rolon mein hai), warna pehla.
export function startRole(prefs: Prefs): PickableRole {
  if (prefs.lastRole !== null && prefs.roles.includes(prefs.lastRole)) return prefs.lastRole;
  return prefs.roles[0] ?? "seller";
}

// Rol list badalne par akhri rol theek rakhna: wo list mein na ho to pehla rol.
export function settleRoles(roles: PickableRole[], lastRole: PickableRole | null): { roles: PickableRole[]; lastRole: PickableRole | null } {
  const next = roles.length > 0 ? roles : [...DEFAULT_ROLES];
  const keep = lastRole !== null && next.includes(lastRole) ? lastRole : (next[0] ?? "seller");
  return { roles: next, lastRole: keep };
}

export function readPrefs(store: KeyValueStore = browserStore()): Prefs {
  return parsePrefs(store.get(PREFS_KEY));
}

export function writePrefs(prefs: Prefs, store: KeyValueStore = browserStore()): void {
  store.set(PREFS_KEY, JSON.stringify(prefs));
}

// Document par attributes lagata hai. document na ho (test ya SSR) to kuch nahi karta.
// system par data-theme hata dete hain, taaki styles.css ka prefers-color-scheme apna kaam kare.
export function applyPrefs(prefs: Prefs): void {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  root.dataset.role = prefs.role;
  root.dataset.textSize = prefs.textSize;
  if (prefs.theme === "system") {
    delete root.dataset.theme;
  } else {
    root.dataset.theme = prefs.theme === "eye_care" ? "eye-care" : prefs.theme;
  }
}
