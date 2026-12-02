import { describe, expect, it } from "vitest";
import { keywordIntent } from "../src/providers/intent";

describe("keywordIntent (Groq fail hone par fallback)", () => {
  it("'back ground' (space ke saath) bhi background maanta hai", () => {
    expect(keywordIntent("back ground change kyu nahi kar sakte ho")).toBe("remove_bg");
    expect(keywordIntent("back ground change karo")).toBe("remove_bg");
  });
  it("'change karo' edit maanta hai", () => {
    expect(keywordIntent("isko change karo")).toBe("edit");
    expect(keywordIntent("इसे बदल करो")).toBe("edit");
  });
  it("sawal ko ask hi rakhta hai", () => {
    expect(keywordIntent("isme kya likha hai")).toBe("ask");
    expect(keywordIntent("iska price kya hai")).toBe("ask");
  });
});
