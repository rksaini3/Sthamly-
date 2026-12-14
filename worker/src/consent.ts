// Sthamly worker: DPDP sahmati (consent). Naya version badlne par sabse dobara sahmati maangi jaati hai.
export const CONSENT_VERSION = "2026-12-14-v1";

export function hasCurrentConsent(version: string | null | undefined): boolean {
  return version === CONSENT_VERSION;
}

// Client se aaya version hi sahi hona chahiye: purana ya galat version qabool nahi.
export function isValidConsentSubmission(version: unknown): version is string {
  return version === CONSENT_VERSION;
}
