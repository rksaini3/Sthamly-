// Sthamly AI Worker: booster kupon ki ganit ke tests.
import { describe, expect, it } from "vitest";
import { checkCouponUsable, discountedPaise, findCoupon, type Coupon } from "../src/coupons";

const NOW = new Date("2026-12-02T00:00:00Z");
const FUTURE = "2027-01-01T00:00:00Z";
const PERCENT: Coupon = { code: "TEST20", percentOff: 20, expiresAt: FUTURE, maxRedemptions: 5 };
const FLAT: Coupon = { code: "FLAT30", amountOffInr: 30, expiresAt: FUTURE, maxRedemptions: 5 };

describe("discountedPaise", () => {
  it("bina kupon ke poori rakam", () => {
    expect(discountedPaise(9900, null)).toBe(9900);
  });
  it("percent: 20% chhoot", () => {
    expect(discountedPaise(9900, PERCENT)).toBe(7920);
  });
  it("flat: ₹30 chhoot", () => {
    expect(discountedPaise(9900, FLAT)).toBe(6900);
  });
  it("₹1 se neeche kabhi nahi jaata", () => {
    const huge: Coupon = { code: "BIG", amountOffInr: 500, expiresAt: FUTURE, maxRedemptions: 1 };
    expect(discountedPaise(9900, huge)).toBe(100);
  });
  it("chhoot kabhi rakam se zyada nahi", () => {
    const over: Coupon = { code: "OVER", percentOff: 150, expiresAt: FUTURE, maxRedemptions: 1 };
    expect(discountedPaise(9900, over)).toBe(100);
  });
});

describe("findCoupon", () => {
  it("chhote letters mein bhi mil jaata hai", () => {
    expect(findCoupon("test20", [PERCENT])?.code).toBe("TEST20");
  });
  it("khali spaces hata kar dhoondhta hai", () => {
    expect(findCoupon("  flat30 ", [FLAT])?.code).toBe("FLAT30");
  });
  it("na mile to null", () => {
    expect(findCoupon("NOPE", [PERCENT])).toBeNull();
  });
});

describe("checkCouponUsable", () => {
  it("chalu kupon usable hai", () => {
    expect(checkCouponUsable(PERCENT, NOW, 0, false)).toBe(true);
  });
  it("samay khatm ho to nahi", () => {
    const old: Coupon = { ...PERCENT, expiresAt: "2026-01-01T00:00:00Z" };
    expect(checkCouponUsable(old, NOW, 0, false)).toBe(false);
  });
  it("kul seema poori ho to nahi", () => {
    expect(checkCouponUsable(PERCENT, NOW, 5, false)).toBe(false);
  });
  it("ek user dobara use nahi kar sakta", () => {
    expect(checkCouponUsable(PERCENT, NOW, 0, true)).toBe(false);
  });
});
