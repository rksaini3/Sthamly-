import { describe, expect, it } from "vitest";
import { normalizeIndianMobile, shopWhatsappLink } from "./shopWhatsappQr";

describe("normalizeIndianMobile", () => {
  it("10 अंक को 91 के साथ बदलता है", () => {
    expect(normalizeIndianMobile("9876543210")).toBe("919876543210");
    expect(normalizeIndianMobile("98765 43210")).toBe("919876543210");
  });
  it("91 के साथ 12 अंक वैसे ही रहते हैं", () => {
    expect(normalizeIndianMobile("+91 98765-43210")).toBe("919876543210");
  });
  it("गलत नंबर पर null", () => {
    expect(normalizeIndianMobile("12345")).toBeNull();
    expect(normalizeIndianMobile("5876543210")).toBeNull();
    expect(normalizeIndianMobile("")).toBeNull();
  });
});

describe("shopWhatsappLink", () => {
  it("बिना संदेश के सिर्फ़ wa.me", () => {
    expect(shopWhatsappLink("919876543210", "  ")).toBe("https://wa.me/919876543210");
  });
  it("संदेश encoded होता है", () => {
    expect(shopWhatsappLink("919876543210", "नमस्ते")).toBe(
      `https://wa.me/919876543210?text=${encodeURIComponent("नमस्ते")}`,
    );
  });
});
