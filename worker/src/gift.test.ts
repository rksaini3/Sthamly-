import { describe, expect, it } from "vitest";
import { giftMessage, normalizeGiftCode } from "./gift";

describe("normalizeGiftCode", () => {
  it("chhote letters aur spaces ko sahi karta hai", () => {
    expect(normalizeGiftCode("  happynew2027 ")).toBe("HAPPYNEW2027");
  });
  it("bahut chhota code galat", () => {
    expect(() => normalizeGiftCode("ab")).toThrow();
  });
  it("string na ho to galat", () => {
    expect(() => normalizeGiftCode(123)).toThrow();
  });
});

describe("giftMessage", () => {
  it("success mein credits dikhte hain", () => {
    expect(giftMessage("ok", 100)).toContain("100 credits");
  });
  it("har status ka message hai", () => {
    for (const s of ["invalid", "expired", "exhausted", "already"] as const) {
      expect(giftMessage(s).length).toBeGreaterThan(0);
    }
  });
});
