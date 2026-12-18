import { describe, expect, it } from "vitest";
import { API_CALL_PAISE } from "../src/api-wallet";
import { TOPUP_PACKS, isTopupId } from "../src/topups";

describe("API wallet", () => {
  it("ek call ka daam 20 paise (₹0.20)", () => {
    expect(API_CALL_PAISE).toBe(20);
  });

  it("apiwallet pack ₹100 ka hai aur 10000 paise jodta hai (500 calls)", () => {
    expect(isTopupId("apiwallet")).toBe(true);
    const pack = TOPUP_PACKS.apiwallet;
    expect(pack.amountInr).toBe(100);
    expect(pack.apiPaise).toBe(10000);
    expect(pack.apiPaise! / API_CALL_PAISE).toBe(500);
  });

  it("booster pack ab bhi wahi hai", () => {
    expect(TOPUP_PACKS.booster.credits).toBe(300);
    expect(TOPUP_PACKS.booster.apiPaise).toBeUndefined();
  });
});
