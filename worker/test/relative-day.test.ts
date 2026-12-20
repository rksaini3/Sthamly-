// "कल / परसों / नरसों" ke din: 20 Dec 2026 (Ravivaar) IST par sahi din aane chahiye.
import { describe, expect, it } from "vitest";
import { isRelativeDayQuestion, relativeDayNote } from "../src/relativeDay";

// 20 Dec 2026, IST dopahar (UTC mein subah) — Ravivaar.
const now = new Date("2026-12-20T07:30:00Z");

describe("relativeDayNote", () => {
  it("कल, परसों, नरसों के सही दिन बताता है", () => {
    const note = relativeDayNote("कल परसों और नर्सों कौन सा दिन रहेगा यह बताओ", now)!;
    expect(note).toContain("आज 20 दिसंबर 2026, रविवार");
    expect(note).toContain("कल 21 दिसंबर 2026, सोमवार");
    expect(note).toContain("परसों 22 दिसंबर 2026, मंगलवार");
    expect(note).toContain("नरसों 23 दिसंबर 2026, बुधवार");
  });

  it("महीने और साल की सीमा पार हो तो भी सही (31 दिसंबर -> 1 जनवरी)", () => {
    const newYearEve = new Date("2026-12-31T07:30:00Z");
    const note = relativeDayNote("कल क्या है", newYearEve)!;
    expect(note).toContain("कल 1 जनवरी 2027");
  });

  it("relative din ka sawal na ho to null", () => {
    expect(isRelativeDayQuestion("भारत की राजधानी क्या है")).toBe(false);
    expect(relativeDayNote("भारत की राजधानी क्या है", now)).toBeNull();
  });
});
