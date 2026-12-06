// Memory ke pure helpers: "याद रखो" pehchaan, safai, aur prompt mein block.
import { describe, expect, it } from "vitest";
import { MEMORY_MAX_CHARS, normalizeMemory, parseRememberCommand, withMemoryContext } from "../src/memory";
import type { ChatMessage } from "../src/providers/types";

describe("parseRememberCommand", () => {
  it("हिंदी और English dono command pehchaanta hai", () => {
    expect(parseRememberCommand("याद रखो: मेरी दुकान सुबह 9 बजे खुलती है")).toBe("मेरी दुकान सुबह 9 बजे खुलती है");
    expect(parseRememberCommand("remember: I sell rice")).toBe("I sell rice");
    expect(parseRememberCommand("Yaad rakho mujhe chai pasand hai")).toBe("mujhe chai pasand hai");
  });

  it("आम बातचीत par null", () => {
    expect(parseRememberCommand("गेहूं कब बोएं?")).toBeNull();
    expect(parseRememberCommand("मैं याद रखूँगा")).toBeNull();
  });

  it("खाली command par खाली string", () => {
    expect(parseRememberCommand("याद रखो:    ")).toBeNull();
  });
});

describe("normalizeMemory", () => {
  it("spaces एक करता है और control characters हटाता है", () => {
    expect(normalizeMemory("  मेरा\u0007 नाम   राम  ")).toBe("मेरा नाम राम");
  });
  it("300 अक्षर पर काटता है", () => {
    expect(Array.from(normalizeMemory("क".repeat(500)))).toHaveLength(MEMORY_MAX_CHARS);
  });
});

describe("withMemoryContext", () => {
  const base: ChatMessage[] = [
    { role: "system", content: "SYS" },
    { role: "user", content: "नमस्ते" },
  ];

  it("यादें न हों तो messages नहीं बदलते", () => {
    expect(withMemoryContext(base, [])).toBe(base);
  });

  it("system message के ठीक बाद यादों का block", () => {
    const out = withMemoryContext(base, [
      { id: "1", content: "मेरी दुकान सुबह 9 बजे खुलती है", created_at: "2026-12-01" },
    ]);
    expect(out[0]?.content).toBe("SYS");
    expect(out[1]?.role).toBe("system");
    expect(out[1]?.content).toContain("- मेरी दुकान सुबह 9 बजे खुलती है");
    expect(out[2]?.content).toBe("नमस्ते");
  });
});
