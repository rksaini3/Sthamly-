import { describe, expect, it } from "vitest";
import { promoMessage, trialIsLive } from "./promo-referrals";

describe("trialIsLive", () => {
  const now = new Date("2026-12-10T00:00:00Z");
  it("trial end se pehle chalta hai", () => {
    expect(trialIsLive("trial", "2027-01-10T00:00:00Z", now)).toBe(true);
  });
  it("trial end ke baad band", () => {
    expect(trialIsLive("trial", "2026-11-10T00:00:00Z", now)).toBe(false);
  });
  it("active ya bina end date ke trial nahi", () => {
    expect(trialIsLive("active", "2027-01-10T00:00:00Z", now)).toBe(false);
    expect(trialIsLive("trial", null, now)).toBe(false);
  });
});

describe("promoMessage", () => {
  it("har result ka Hindi message hai", () => {
    expect(promoMessage("ok")).toMatch(/trial/);
    expect(promoMessage("exhausted")).toMatch(/सीमा/);
    expect(promoMessage("invalid")).toMatch(/सही नहीं/);
  });
});
