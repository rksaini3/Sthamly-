import { describe, expect, it } from "vitest";
import { cleanSnapshot, snapshotOf } from "../src/agentShare";

describe("agent share snapshot", () => {
  it("snapshot mein apps ya owner ki jaankari nahi jaati", () => {
    const snap = snapshotOf({
      name: "Investor",
      instructions: "आप निवेश सलाहकार हैं।",
      tools: { web_search: true, citations: true, style_check: false, code_format: false },
      language: "hinglish",
      starters: ["a", "b", "c"],
      // @ts-expect-error: extra fields (apps, user_id) snapshot mein nahi aane chahiye
      apps: ["gmail"],
      user_id: "u1",
    });
    expect(Object.keys(snap).sort()).toEqual(["instructions", "language", "name", "starters", "tools"]);
    expect(JSON.stringify(snap)).not.toContain("gmail");
    expect(JSON.stringify(snap)).not.toContain("u1");
  });

  it("DB mein gadbad ho to bhi saaf copy banti hai", () => {
    const clean = cleanSnapshot({ name: "  Ravi  ", instructions: "x", tools: { web_search: "yes" }, language: "zz", starters: "bad" });
    expect(clean.name).toBe("Ravi");
    expect(clean.tools.web_search).toBe(false);
    expect(clean.language).toBe("hi");
    expect(Array.isArray(clean.starters)).toBe(true);
  });
});
