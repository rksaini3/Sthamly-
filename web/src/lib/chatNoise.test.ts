import { describe, expect, it } from "vitest";
import { isNoiseChatTitle } from "./chatNoise";

describe("isNoiseChatTitle", () => {
  it("chhoti, bekaar chats chhupti hain", () => {
    expect(isNoiseChatTitle("Hi")).toBe(true);
    expect(isNoiseChatTitle("Hi!")).toBe(true);
    expect(isNoiseChatTitle("  hello ")).toBe(true);
    expect(isNoiseChatTitle("नमस्ते")).toBe(true);
    expect(isNoiseChatTitle("")).toBe(true);
  });
  it("asli sawal wali chats nahi chhupti", () => {
    expect(isNoiseChatTitle("Hi, मुनाफ़ा कैसे निकालें")).toBe(false);
    expect(isNoiseChatTitle("GST रिटर्न कब भरें")).toBe(false);
    expect(isNoiseChatTitle("नई चैट")).toBe(false);
  });
});
