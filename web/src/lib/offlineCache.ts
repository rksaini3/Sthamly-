// Sthamly AI web: offline ke liye chhota cache (sirf is device par). Browser storage band ho to chup-chaap skip.
const PREFIX = "sth-offline-v1:";

export function saveOffline<T>(key: string, value: T): void {
  try {
    localStorage.setItem(PREFIX + key, JSON.stringify({ at: Date.now(), value }));
  } catch {
    // Storage bhar gaya ya band hai: cache na ho to bhi app chalta hai.
  }
}

export function loadOffline<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(PREFIX + key);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { value?: T };
    return parsed.value ?? null;
  } catch {
    return null;
  }
}

// Network nahi hai, ya fetch hi nahi pahunchi (TypeError). Server ka galat jawab (4xx/5xx) is mein nahi aata.
export function isOfflineError(err: unknown): boolean {
  if (typeof navigator !== "undefined" && navigator.onLine === false) return true;
  return err instanceof TypeError;
}
