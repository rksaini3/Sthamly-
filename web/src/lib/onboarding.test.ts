import { describe, expect, it } from "vitest";
import { DEFAULT_PREFS, type Prefs } from "./prefs";
import { mergeServerChoices, needsOnboarding, pickRoleFirst, serverLanguageFor } from "./onboarding";

const base: Prefs = { ...DEFAULT_PREFS, roles: ["creator"], lastRole: null };

describe("needsOnboarding", () => {
  it("naye user ko onboarding chahiye, purane ko nahi", () => {
    expect(needsOnboarding({ onboarded: false, role: null, lang_choice: "auto" })).toBe(true);
    expect(needsOnboarding({ onboarded: true, role: "seller", lang_choice: "hi" })).toBe(false);
  });
  it("field na aaye to purane server par user ko nahi rokte", () => {
    expect(needsOnboarding({ role: null, lang_choice: "auto" } as unknown as { onboarded: boolean; role: null; lang_choice: string })).toBe(false);
  });
});

describe("pickRoleFirst", () => {
  it("chuna hua role pehle aata hai aur dobara nahi jaata", () => {
    const next = pickRoleFirst(base, "seller");
    expect(next.roles).toEqual(["seller", "creator"]);
    expect(next.lastRole).toBe("seller");
  });
});

describe("mergeServerChoices", () => {
  it("naye device par server ka role aur bhasha lagti hai", () => {
    const out = mergeServerChoices(
      { onboarded: true, role: "study", lang_choice: "hinglish" },
      { prefs: base, hasLangChoice: false },
    );
    expect(out.prefs?.lastRole).toBe("study");
    expect(out.lang).toBe("hinglish");
  });

  it("local chunav server se upar rehta hai", () => {
    const local: Prefs = { ...base, lastRole: "creator" };
    const out = mergeServerChoices(
      { onboarded: true, role: "study", lang_choice: "en" },
      { prefs: local, hasLangChoice: true },
    );
    expect(out.prefs).toBeNull();
    expect(out.lang).toBeNull();
  });

  it("galat server role ya bhasha par kuch nahi badalta", () => {
    const out = mergeServerChoices(
      { onboarded: true, role: "farmer", lang_choice: "xx" },
      { prefs: base, hasLangChoice: false },
    );
    expect(out.prefs).toBeNull();
    expect(out.lang).toBeNull();
  });
});

describe("serverLanguageFor", () => {
  it("auto ko server par hi bhasha bana deta hai", () => {
    expect(serverLanguageFor("auto")).toBe("hi");
    expect(serverLanguageFor("en")).toBe("en");
  });
});
