import { describe, expect, it } from "vitest";
import { withFinalLanguageRule } from "./chat";

describe("withFinalLanguageRule", () => {
  it("bhasha ka niyam sawal ke theek pehle aata hai", () => {
    const out = withFinalLanguageRule(
      [
        { role: "system", content: "base" },
        { role: "system", content: "एजेंट के हिंदी निर्देश" },
        { role: "user", content: "DPDP kya hai" },
      ],
      "hinglish",
    );
    expect(out.at(-2)?.content).toContain("Always reply in Hinglish");
    expect(out.at(-1)?.content).toBe("DPDP kya hai");
  });
});
