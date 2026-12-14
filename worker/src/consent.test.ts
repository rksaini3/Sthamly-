import { describe, expect, it } from "vitest";
import { CONSENT_VERSION, hasCurrentConsent, isValidConsentSubmission } from "./consent";

describe("consent", () => {
  it("sirf current version par sahmati maani jaati hai", () => {
    expect(hasCurrentConsent(CONSENT_VERSION)).toBe(true);
    expect(hasCurrentConsent("purana-version")).toBe(false);
    expect(hasCurrentConsent(null)).toBe(false);
  });

  it("galat ya purana version submit nahi hota", () => {
    expect(isValidConsentSubmission(CONSENT_VERSION)).toBe(true);
    expect(isValidConsentSubmission("2025-01-01")).toBe(false);
    expect(isValidConsentSubmission(undefined)).toBe(false);
  });
});
