import { describe, expect, it } from "vitest";
import { aggregateMemberUsage } from "../src/org-usage";

describe("sangathan ka usage jodna", () => {
  it("sirf members ka hisaab; spend absolute, logs ginti aur ₹ jodkar", () => {
    const out = aggregateMemberUsage(
      ["a", "b"],
      [{ user_id: "a", amount: -5 }, { user_id: "a", amount: -3 }, { user_id: "x", amount: -100 }],
      [{ user_id: "a", estimated_cost_inr: 0.1 }, { user_id: "a", estimated_cost_inr: 0.25 }, { user_id: "b", estimated_cost_inr: null }],
      { a: 40, b: 0 },
    );
    expect(out.find((m) => m.user_id === "a")).toEqual({
      user_id: "a", credits_spent: 8, ai_requests: 2, est_cost_inr: 0.35, api_calls: 40, monthly_cap_inr: null, spend_inr: 8.35,
    });
    expect(out.find((m) => m.user_id === "b")).toEqual({
      user_id: "b", credits_spent: 0, ai_requests: 1, est_cost_inr: 0, api_calls: 0, monthly_cap_inr: null, spend_inr: 0,
    });
    expect(out.find((m) => m.user_id === "x")).toBeUndefined();
  });
});
