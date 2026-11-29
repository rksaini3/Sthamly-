// Plan ka rank: super aur basic bhi pehchane jaayein (pehle 'super' par chat internal error deta tha).
import { describe, expect, it } from "vitest";
import { PAID_TIERS, planRank, TIER_TO_DB_PLAN } from "../src/tiers";

describe("planRank", () => {
  it("super aur har paid tier ka rank mile", () => {
    expect(planRank("super")).toBeGreaterThan(planRank("free"));
    for (const tier of PAID_TIERS) {
      expect(planRank(TIER_TO_DB_PLAN[tier])).toBeGreaterThanOrEqual(0);
    }
  });

  it("super sabse upar hai, free sabse neeche", () => {
    expect(planRank("super")).toBeGreaterThan(planRank("pro"));
    expect(planRank("free")).toBe(0);
  });

  it("ajnaat naam par -1", () => {
    expect(planRank("gold")).toBe(-1);
  });
});
