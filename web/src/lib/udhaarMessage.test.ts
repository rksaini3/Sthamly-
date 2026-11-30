import { describe, expect, it } from "vitest";
import { buildUdhaarMessage, validateUdhaar, whatsappLink } from "./udhaarMessage";

describe("udhaar sandesh", () => {
  it("naam, rakam aur samay har tone mein", () => {
    for (const tone of ["polite", "normal", "strict"] as const) {
      const m = buildUdhaarMessage({ name: "रमेश", amount: 500, due: "कल", tone });
      expect(m).toContain("रमेश");
      expect(m).toContain("₹500");
      expect(m).toContain("कल");
    }
  });

  it("tone ke hisaab se alag vaakya", () => {
    const polite = buildUdhaarMessage({ name: "अ", amount: 1, due: "आज", tone: "polite" });
    const strict = buildUdhaarMessage({ name: "अ", amount: 1, due: "आज", tone: "strict" });
    expect(polite).not.toBe(strict);
    expect(polite).toContain("धन्यवाद");
  });

  it("validation", () => {
    expect(validateUdhaar("  ", 100)).not.toBeNull();
    expect(validateUdhaar("रमेश", 0)).not.toBeNull();
    expect(validateUdhaar("रमेश", 100)).toBeNull();
  });

  it("WhatsApp link: 10 ank par 91, text encode", () => {
    const link = whatsappLink("नमस्ते", "98765 43210");
    expect(link.startsWith("https://wa.me/919876543210?text=")).toBe(true);
    expect(link).toContain(encodeURIComponent("नमस्ते"));
    expect(whatsappLink("hi")).toBe("https://wa.me/?text=hi");
  });
});
