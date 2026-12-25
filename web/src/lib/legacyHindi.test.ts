import { describe, expect, it } from "vitest";
import { fixLegacyHindi } from "./legacyHindi";

describe("fixLegacyHindi", () => {
  it("Kruti Dev shabd Unicode Hindi mein badalta hai", () => {
    expect(fixLegacyHindi("fo\"k;")).toBe("विषय");
    expect(fixLegacyHindi("'kqØuhfr")).toBe("शुक्रनीति");
    expect(fixLegacyHindi("Hkkjr")).toBe("भारत");
  });
  it("English shabd jaise hain waise rehte hain", () => {
    const eng = "Limitation Act 1963 for the key walk don't avkward Law of Torts";
    expect(fixLegacyHindi(eng)).toBe(eng);
  });
  it("Devanagari wala text nahi chhedta", () => {
    expect(fixLegacyHindi("विषय Law")).toBe("विषय Law");
  });
});
