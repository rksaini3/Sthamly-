import { describe, expect, it } from "vitest";
import { LANGUAGE_RULES } from "./chat";

describe("LANGUAGE_RULES", () => {
  it("har bhasha ka niyam ek hi bhasha ka hai", () => {
    expect(LANGUAGE_RULES.en).toMatch(/English only/);
    expect(LANGUAGE_RULES.hi).toMatch(/Devanagari/);
    expect(LANGUAGE_RULES.hinglish).toMatch(/Roman script/);
  });
});
