import { describe, expect, it } from "vitest";
import { looksLikeAppTask } from "../src/composio/toolLoop";

describe("connect wale Hinglish vaakya", () => {
  it("'jod lo' se app-kaam pehchaana jaata hai, jab juda hua app dusra ho", () => {
    expect(looksLikeAppTask("Gmail jod lo", ["notion"])).toBe(true);
  });
  it("'connect' shabd bhi app-kaam hai", () => {
    expect(looksLikeAppTask("gmail connect karo", ["notion"])).toBe(true);
  });
  it("saadhaarn baat par app-kaam nahi", () => {
    expect(looksLikeAppTask("aaj mausam kaisa hai", ["notion"])).toBe(false);
  });
});
