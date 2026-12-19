import { describe, expect, it } from "vitest";
import { wrapLines } from "./roomShare";

// Har akshar 10px chauda maante hain.
const measure = (s: string) => Array.from(s).length * 10;

describe("wrapLines", () => {
  it("shabdon ko chaudai ke andar todta hai", () => {
    expect(wrapLines(measure, "aa bb cc dd", 50)).toEqual(["aa bb", "cc dd"]);
  });
  it("nayi line (\\n) aur khaali line rakhta hai", () => {
    expect(wrapLines(measure, "ab\n\ncd", 100)).toEqual(["ab", "", "cd"]);
  });
  it("bahut lamba shabd akshar se toot jata hai, kuch khota nahi", () => {
    const lines = wrapLines(measure, "abcdefghij", 40);
    expect(lines.join("")).toBe("abcdefghij");
    expect(lines.every((l) => measure(l) <= 40)).toBe(true);
  });
  it("Devanagari shabd bhi", () => {
    expect(wrapLines(measure, "नमस्ते दोस्त", 70).join(" ")).toBe("नमस्ते दोस्त");
  });
});
