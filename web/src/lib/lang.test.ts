// Bhasha pehchan ke tests: hindi, english, roman hindi (hi maana jaata hai), chhota text, aur link.
import { describe, expect, it } from "vitest";
import { detectLanguage, isLangChoice } from "./lang";

describe("detectLanguage", () => {
  it("sirf hindi (devanagari) -> hi", () => {
    expect(detectLanguage("मेरी दुकान का हिसाब बताओ")).toBe("hi");
  });

  it("sirf english -> en", () => {
    expect(detectLanguage("how do I write a price list")).toBe("en");
  });

  it("roman hindi -> hi", () => {
    expect(detectLanguage("kaise ho bhai, price batao")).toBe("hi");
  });

  it("hindi aur english ka mix -> hi", () => {
    expect(detectLanguage("मेरी shop के लिए poster बनाओ")).toBe("hi");
  });

  it("bahut chhota text -> null (pichhli bhasha chalegi)", () => {
    expect(detectLanguage("ok")).toBeNull();
  });

  it("link ko nahi ginta", () => {
    expect(detectLanguage("https://example.com")).toBeNull();
  });

  it("chunav ki sahi value pehchanta hai", () => {
    expect(isLangChoice("auto")).toBe(true);
    expect(isLangChoice("hinglish")).toBe(false);
    expect(isLangChoice("fr")).toBe(false);
  });
});