// Cookie / analytics sahmati ka faisla. Browser ke localStorage mein rehta hai.
// "essential": sirf zaroori (login session). "all": analytics (GA4) bhi.
export const COOKIE_CONSENT_KEY = "sth_cookie_consent";
export type CookieChoice = "essential" | "all";

export function readCookieChoice(storage: Pick<Storage, "getItem"> | null = safeStorage()): CookieChoice | null {
  try {
    const v = storage?.getItem(COOKIE_CONSENT_KEY);
    return v === "essential" || v === "all" ? v : null;
  } catch {
    return null;
  }
}

export function writeCookieChoice(choice: CookieChoice, storage: Pick<Storage, "setItem"> | null = safeStorage()): void {
  try {
    storage?.setItem(COOKIE_CONSENT_KEY, choice);
  } catch {
    // localStorage band ho to chup: agli baar phir poochha jaayega.
  }
}

// GA ko naye faisle ki khabar dena (Google Consent Mode).
export function applyAnalyticsConsent(choice: CookieChoice): void {
  try {
    const w = window as unknown as { gtag?: (...args: unknown[]) => void };
    w.gtag?.("consent", "update", { analytics_storage: choice === "all" ? "granted" : "denied" });
  } catch {
    // GA na ho to app nahi rukta.
  }
}

function safeStorage(): Storage | null {
  try {
    return typeof window !== "undefined" ? window.localStorage : null;
  } catch {
    return null;
  }
}
