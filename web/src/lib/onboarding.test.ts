import { describe, expect, it } from "vitest";
import { mergeServerChoices, needsOnboarding, serverLanguageFor } from "./onboarding";

describe("needsOnboarding", () => {
  it("naye user ko onboarding chahiye, purane ko nahi", () => {
    expect(needsOnboarding({ onboarded: false, role: null, lang_choice: "auto" })).toBe(true);
    expect(needsOnboarding({ onboarded: true, role: "general", lang_choice: "hi" })).toBe(false);
  });
  it("field na aaye to purane server par user ko nahi rokte", () => {
    expect(needsOnboarding({ role: null, lang_choice: "auto" } as unknown as { onboarded: boolean; role: null; lang_choice: string })).toBe(false);
  });
});

describe("mergeServerChoices", () => {
  it("naye device par server ki bhasha lagti hai", () => {
    expect(mergeServerChoices({ onboarded: true, role: "general", lang_choice: "en" }, { hasLangChoice: false }).lang).toBe("en");
  });

  it("local chunav server se upar rehta hai", () => {
    expect(mergeServerChoices({ onboarded: true, role: "general", lang_choice: "en" }, { hasLangChoice: true }).lang).toBeNull();
  });

  it("galat bhasha par kuch nahi badalta", () => {
    expect(mergeServerChoices({ onboarded: true, role: "general", lang_choice: "xx" }, { hasLangChoice: false }).lang).toBeNull();
  });
});

describe("serverLanguageFor", () => {
  it("auto ko server par hi bhasha bana deta hai", () => {
    expect(serverLanguageFor("auto")).toBe("hi");
    expect(serverLanguageFor("en")).toBe("en");
  });
});
