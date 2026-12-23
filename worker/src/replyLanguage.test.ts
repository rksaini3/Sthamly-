import { describe, expect, it } from "vitest";
import { detectReplyLanguage } from "./replyLanguage";

describe("detectReplyLanguage", () => {
  it("Devanagari message par hi", () => {
    expect(detectReplyLanguage("भारत में AI क्या है")).toBe("hi");
  });
  it("saaf English message par en", () => {
    expect(detectReplyLanguage("What is the DPDP Act and how does it apply to AI agent builders?")).toBe("en");
  });
  it("Hinglish message par null (settings wali bhasha)", () => {
    expect(detectReplyLanguage("India mein AI Platforms ke liye DPDP Act kya hai")).toBeNull();
  });
  it("chhota message par null", () => {
    expect(detectReplyLanguage("hello")).toBeNull();
  });
});
