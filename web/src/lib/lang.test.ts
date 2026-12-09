// Bhasha pehchan ke tests: hindi, english, hinglish, chhota text, aur link.
import { describe, expect, it } from "vitest";
import { detectLanguage, isLangChoice } from "./lang";

describe("detectLanguage", () => {
  it("sirf hindi (devanagari) -> hi", () => {
    expect(detectLanguage("मेरी दुकान का हिसाब बताओ")).toBe("hi");
  });

  it("sirf english -> en", () => {
    expect(detectLanguage("how do I write a price list")).toBe("en");
  });

  it("roman hindi -> hinglish", () => {
    expect(detectLanguage("kaise ho bhai, price batao")).toBe("hinglish");
  });

  it("hindi aur english ka mix -> hinglish", () => {
    expect(detectLanguage("मेरी shop के लिए poster बनाओ")).toBe("hinglish");
  });

  it("bahut chhota text -> null (pichhli bhasha chalegi)", () => {
    expect(detectLanguage("ok")).toBeNull();
  });

  it("link ko nahi ginta", () => {
    expect(detectLanguage("https://example.com")).toBeNull();
  });

  it("chunav ki sahi value pehchanta hai", () => {
    expect(isLangChoice("auto")).toBe(true);
    expect(isLangChoice("hinglish")).toBe(true);
    expect(isLangChoice("fr")).toBe(false);
  });
});
describe("Malayalam", () => {
  it("Malayalam lipi wala message ml pehchanta hai", () => {
    expect(detectLanguage("എന്റെ കട എവിടെയാണ്?")).toBe("ml");
  });
  it("ml chunav ke roop mein chalta hai", () => {
    expect(isLangChoice("ml")).toBe(true);
  });
});
