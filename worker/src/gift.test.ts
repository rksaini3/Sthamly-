import { describe, expect, it } from "vitest";
import { findGift, giftMessage, type GiftCode } from "./gift";

const list: GiftCode[] = [{ code: "HAPPYNEW2027", credits: 100, expiresAt: "2027-01-15T23:59:59+05:30" }];

describe("findGift", () => {
  it("sahi code chhote letters mein bhi chalta hai", () => {
    const r = findGift("happynew2027", new Date("2027-01-01T00:00:00+05:30"), list);
    expect(r.result).toBe("ok");
    expect(r.gift?.credits).toBe(100);
  });
  it("galat code invalid", () => {
    expect(findGift("NOPE", new Date(), list).result).toBe("invalid");
  });
  it("expiry ke baad expired", () => {
    expect(findGift("HAPPYNEW2027", new Date("2027-01-16T00:00:00+05:30"), list).result).toBe("expired");
  });
  it("expiry ke din raat tak chalta hai", () => {
    expect(findGift("HAPPYNEW2027", new Date("2027-01-15T23:59:00+05:30"), list).result).toBe("ok");
  });
});

describe("giftMessage", () => {
  it("credits ke saath success message", () => {
    expect(giftMessage("ok", 100)).toContain("100 credits");
  });
});
