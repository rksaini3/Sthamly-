// System prompt mein "apna introduction mat do" wala niyam Hinglish aur English dono mein hona chahiye.
// Warna greeting par model poora introduction de deta hai (Karan ke chat jaisa).
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

describe("chat system prompt: no self-introduction", () => {
  // Vitest worker folder se chalta hai, isliye path worker/ ke hisaab se.
  const src = readFileSync("src/routes/chat.ts", "utf8");
  const start = src.indexOf("const SYSTEM_PROMPTS");
  const end = src.indexOf("};", start);
  const block = src.slice(start, end);

  it("Hinglish aur English prompt dono mein rule hai", () => {
    const rule = "Do not introduce yourself";
    expect(block.split(rule).length - 1).toBe(2);
  });

  it("Hindi prompt mein pehle se 'अपना परिचय न दें' hai", () => {
    expect(block).toContain("अपना परिचय न दें");
  });
});
