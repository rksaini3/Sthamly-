// Web mode chips: tutor chip maujood, aur uska "khabar nahi" wala note.
import { describe, expect, it } from "vitest";
import { MODES } from "./modes";

describe("tutor chip", () => {
  it("tutor mode chip hai aur note mein khabar ka zikr hai", () => {
    const tutor = MODES.find((m) => m.key === "tutor");
    expect(tutor).toBeTruthy();
    expect(tutor?.note).toContain("खबरें नहीं");
    expect(tutor?.suggestions.length).toBeGreaterThan(0);
  });
});
