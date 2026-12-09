// Sthamly AI web: halka vibration feedback. Sirf jahan browser support kare (Android Chrome). iPhone Safari par kuch nahi hota.
export function tapFeedback(ms = 10): void {
  try {
    if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function") {
      navigator.vibrate(ms);
    }
  } catch {
    // ignore: feedback optional hai
  }
}
