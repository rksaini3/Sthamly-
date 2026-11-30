import { describe, expect, it } from "vitest";
import {
  buildPartnerFilter,
  isLoginWithPhone,
  isRatingDue,
  parseCity,
  parsePincode,
  parseQuestion,
  parseRating,
  parseUuid,
  ratingOf,
  toExpertView,
  whatsappUrl,
} from "../src/routes/experts";

describe("experts: input", () => {
  it("shahar: letters, khaali ya galat ho to null", () => {
    expect(parseCity(" Lucknow ")).toBe("Lucknow");
    expect(parseCity("लखनऊ")).toBe("लखनऊ");
    expect(parseCity("L")).toBeNull();
    expect(parseCity("Luck;now")).toBeNull();
    expect(parseCity(null)).toBeNull();
  });
  it("pincode: ठीक 6 अंक", () => {
    expect(parsePincode("226010")).toBe("226010");
    expect(parsePincode("2260")).toBeNull();
    expect(parsePincode("22601a")).toBeNull();
  });
  it("rating 1 se 5 integer", () => {
    expect(parseRating(4)).toBe(4);
    expect(parseRating(0)).toBeNull();
    expect(parseRating(6)).toBeNull();
    expect(parseRating(3.5)).toBeNull();
  });
  it("sawal 1 se 300 akshar", () => {
    expect(parseQuestion("  GST kab bharein?  ")).toBe("GST kab bharein?");
    expect(parseQuestion("   ")).toBeNull();
    expect(parseQuestion("a".repeat(301))).toBeNull();
  });
  it("uuid check", () => {
    expect(parseUuid("123e4567-e89b-12d3-a456-426614174000")).toBe("123e4567-e89b-12d3-a456-426614174000");
    expect(parseUuid("not-a-uuid")).toBeNull();
  });
});

describe("experts: filter, rating, link", () => {
  it("filter: shahar, pincode, ya dono; khaali ho to null", () => {
    expect(buildPartnerFilter(null, null)).toBeNull();
    expect(buildPartnerFilter("Lucknow", null)).toBe("or=(city.ilike.Lucknow)");
    expect(buildPartnerFilter(null, "226010")).toBe("or=(pincode.eq.226010)");
    expect(buildPartnerFilter("Lucknow", "226010")).toBe("or=(city.ilike.Lucknow,pincode.eq.226010)");
  });
  it("rating ek dashamlav tak, bina rating ke 0", () => {
    expect(ratingOf(0, 0)).toBe(0);
    expect(ratingOf(13, 3)).toBe(4.3);
  });
  it("ExpertView mein phone nahi", () => {
    const view = toExpertView({
      id: "1",
      name: "CSC Center",
      category: "csc",
      city: "Lucknow",
      pincode: null,
      specialty: "आधार",
      verified: true,
      rating_sum: 10,
      rating_count: 2,
    });
    expect(view).toEqual({
      id: "1",
      name: "CSC Center",
      category: "csc",
      city: "Lucknow",
      verified: true,
      specialty: "आधार",
      rating: 5,
      ratingCount: 2,
    });
    expect(Object.keys(view)).not.toContain("whatsapp");
    expect(Object.keys(view)).not.toContain("phone");
  });
  it("wa.me link encoded text ke saath", () => {
    expect(whatsappUrl("919876543210", "नमस्ते")).toBe(
      `https://wa.me/919876543210?text=${encodeURIComponent("नमस्ते")}`,
    );
  });
  it("login: phone wala user hi lead bhej sakta hai", () => {
    expect(isLoginWithPhone({ phone: "+919876543210" })).toBe(true);
    expect(isLoginWithPhone({ phone: null })).toBe(false);
    expect(isLoginWithPhone({ phone: "abc" })).toBe(false);
  });
  it("rating 24 ghante ke baad hi", () => {
    const created = "2026-11-29T10:00:00.000Z";
    expect(isRatingDue(created, Date.parse("2026-11-30T09:59:00.000Z"))).toBe(false);
    expect(isRatingDue(created, Date.parse("2026-11-30T10:00:00.000Z"))).toBe(true);
  });
});
