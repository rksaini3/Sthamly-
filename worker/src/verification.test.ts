import { describe, expect, it } from "vitest";
import { EXPERT_SHARE_PAISE, MIN_PAYOUT_PAISE, PLATFORM_FEE_PAISE, RESPONSE_WINDOW_MS, TICKET_PAISE } from "./verification";

describe("expert verification paisa ka hisaab", () => {
  it("₹49 = ₹35 expert + ₹14 platform", () => {
    expect(TICKET_PAISE).toBe(4900);
    expect(EXPERT_SHARE_PAISE + PLATFORM_FEE_PAISE).toBe(TICKET_PAISE);
    expect(EXPERT_SHARE_PAISE).toBe(3500);
    expect(PLATFORM_FEE_PAISE).toBe(1400);
  });
  it("payout kam se kam ₹500, jawab ke liye 2 ghante", () => {
    expect(MIN_PAYOUT_PAISE).toBe(50000);
    expect(RESPONSE_WINDOW_MS).toBe(2 * 60 * 60 * 1000);
  });
});

describe("istDayStartIso", () => {
  it("IST ki raat 00:00 ka UTC deta hai", async () => {
    const { istDayStartIso } = await import("./verification");
    // 2026-12-11 05:00 IST = 2026-12-10 23:30 UTC; IST ka din 11 Dec 00:00 IST = 10 Dec 18:30 UTC
    expect(istDayStartIso(new Date("2026-12-10T23:30:00Z"))).toBe("2026-12-10T18:30:00.000Z");
  });
});
