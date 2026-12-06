import { describe, expect, it } from "vitest";
import { keywordIntent } from "../src/providers/intent";

describe("keywordIntent (Groq fail hone par fallback)", () => {
  it("'back ground' (space ke saath) bhi background maanta hai", () => {
    expect(keywordIntent("back ground change kyu nahi kar sakte ho")).toBe("remove_bg");
    expect(keywordIntent("back ground change karo")).toBe("remove_bg");
  });
  it("'safed' / 'sfa' (white) bhi background ka remove_bg maanta hai", () => {
    expect(keywordIntent("Iska background sfa kro")).toBe("remove_bg");
    expect(keywordIntent("iska safed background karo")).toBe("remove_bg");
  });
  it("'change karo' edit maanta hai", () => {
    expect(keywordIntent("isko change karo")).toBe("edit");
    expect(keywordIntent("इसे बदल करो")).toBe("edit");
  });
  it("background hatana + naya use case maange to edit", () => {
    expect(keywordIntent("Iska background saaf kreke istemal hote huwe use case ka image bnao")).toBe("edit");
    expect(keywordIntent("background hatao aur kitchen mein rakh ke dikhao")).toBe("edit");
  });
  it("sirf background saaf karne ko remove_bg hi rakhta hai", () => {
    expect(keywordIntent("background saaf karo")).toBe("remove_bg");
  });
  it("sawal ko ask hi rakhta hai", () => {
    expect(keywordIntent("isme kya likha hai")).toBe("ask");
    expect(keywordIntent("iska price kya hai")).toBe("ask");
  });
});
