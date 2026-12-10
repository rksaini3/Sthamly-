import { describe, expect, it } from "vitest";
import { BOOSTER_COPY, PLAN_COPY, plansText } from "./plansText";

const DEVANAGARI = /[ऀ-ॿ]/;

describe("plansText", () => {
  it("English mein koi Hindi akshar nahi aata", () => {
    const en = plansText("en");
    const texts = [
      en.t("title"),
      en.t("intro"),
      en.t("rulesNote"),
      en.t("paid"),
      en.t("unavailable"),
      en.resetOn("1 May 2027"),
      en.creditsPerMonth("1,000"),
      en.inviteBody(300),
      en.planName("plus"),
      ...Object.values(PLAN_COPY).flatMap((p) => [p.title, ...p.benefits]),
      BOOSTER_COPY.title,
      BOOSTER_COPY.note,
    ];
    for (const text of texts) {
      expect(text).not.toMatch(DEVANAGARI);
    }
  });

  it("Hindi mein Hindi hi aata hai", () => {
    const hi = plansText("hi");
    expect(hi.t("title")).toMatch(DEVANAGARI);
    expect(hi.planName("plus")).toBe("बेसिक");
    expect(hi.inviteBody(300)).toContain("300 बूस्टर क्रेडिट");
  });

  it("English plan names database naam se mil jaate hain", () => {
    expect(plansText("en").planName("plus")).toBe("Basic");
    expect(plansText("en").planName("super")).toBe("Super");
  });
});
