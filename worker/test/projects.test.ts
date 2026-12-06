// Projects ke pure helpers: naam aur nirdesh ki safai, ID, aur chat mein nirdesh ka block.
import { describe, expect, it } from "vitest";
import { cleanInstructions, cleanProjectName, isProjectId, PROJECT_INSTRUCTIONS_MAX, withProjectInstructions } from "../src/projects";

describe("cleanProjectName", () => {
  it("spaces एक करता है और trim करता है", () => {
    expect(cleanProjectName("  मेरी   दुकान ")).toBe("मेरी दुकान");
  });
  it("खाली नाम reject", () => {
    expect(() => cleanProjectName("   ")).toThrow();
    expect(() => cleanProjectName(42)).toThrow();
  });
  it("60 अक्षर से ज़्यादा reject", () => {
    expect(() => cleanProjectName("क".repeat(61))).toThrow();
    expect(cleanProjectName("क".repeat(60))).toHaveLength(60);
  });
});

describe("cleanInstructions", () => {
  it("newline रखता है, control characters हटाता है", () => {
    expect(cleanInstructions("पंक्ति 1\nपंक्ति 2\u0007")).toBe("पंक्ति 1\nपंक्ति 2");
  });
  it("सीमा से ज़्यादा reject", () => {
    expect(() => cleanInstructions("क".repeat(PROJECT_INSTRUCTIONS_MAX + 1))).toThrow();
  });
});

describe("isProjectId", () => {
  it("UUID सही, बाकी गलत", () => {
    expect(isProjectId("123e4567-e89b-12d3-a456-426614174000")).toBe(true);
    expect(isProjectId("abc")).toBe(false);
  });
});

describe("withProjectInstructions", () => {
  const base = [
    { role: "system" as const, content: "SYS" },
    { role: "user" as const, content: "सवाल" },
  ];
  it("निर्देश न हों तो messages जस के तस", () => {
    expect(withProjectInstructions(base, null)).toBe(base);
    expect(withProjectInstructions(base, "   ")).toBe(base);
  });
  it("system message के बाद निर्देश का block", () => {
    const out = withProjectInstructions(base, "हमेशा हिंदी में");
    expect(out[1]?.role).toBe("system");
    expect(out[1]?.content).toContain("हमेशा हिंदी में");
    expect(out[2]?.content).toBe("सवाल");
  });
});
