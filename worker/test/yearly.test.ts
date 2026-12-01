import { describe, expect, it } from "vitest";
import { planIdFor, resolvePlan } from "../src/routes/billing";
import { yearlyMonthRef } from "../src/yearly-credits";
import type { Env } from "../src/env";

const env = {
  RAZORPAY_PLAN_ID_BASIC: "plan_bm",
  RAZORPAY_PLAN_ID_PRO: "plan_pm",
  RAZORPAY_PLAN_ID_SUPER: "plan_sm",
  RAZORPAY_PLAN_ID_BASIC_YEARLY: "plan_by",
  RAZORPAY_PLAN_ID_PRO_YEARLY: "plan_py",
  RAZORPAY_PLAN_ID_SUPER_YEARLY: "plan_sy",
} as unknown as Env;

const USER = "3f2504e0-4f89-41d3-9a0c-0305e82c3301";

describe("yearlyMonthRef", () => {
  it("ek hi mahine mein same ref, agle mahine alag", () => {
    const a = yearlyMonthRef(USER, new Date("2026-12-01T00:10:00Z"));
    const b = yearlyMonthRef(USER, new Date("2026-12-31T23:50:00Z"));
    const c = yearlyMonthRef(USER, new Date("2027-01-01T00:10:00Z"));
    expect(a).toBe(`yearly:${USER}:2026-12`);
    expect(b).toBe(a);
    expect(c).toBe(`yearly:${USER}:2027-01`);
  });
});

describe("planIdFor", () => {
  it("cycle ke hisaab se sahi plan id", () => {
    expect(planIdFor(env, "basic")).toBe("plan_bm");
    expect(planIdFor(env, "basic", "monthly")).toBe("plan_bm");
    expect(planIdFor(env, "pro", "yearly")).toBe("plan_py");
    expect(planIdFor(env, "super", "yearly")).toBe("plan_sy");
  });
});

describe("resolvePlan", () => {
  it("plan id se tier aur cycle pehchanta hai (dono cycle)", () => {
    expect(resolvePlan(env, {}, "plan_by")).toEqual({ tier: "basic", cycle: "yearly" });
    expect(resolvePlan(env, {}, "plan_sm")).toEqual({ tier: "super", cycle: "monthly" });
  });

  it("notes ko pehle maanta hai, cycle na ho to monthly", () => {
    expect(resolvePlan(env, { tier: "pro", cycle: "yearly" }, "x")).toEqual({ tier: "pro", cycle: "yearly" });
    expect(resolvePlan(env, { tier: "pro" }, "x")).toEqual({ tier: "pro", cycle: "monthly" });
  });

  it("ajnaat plan id par null", () => {
    expect(resolvePlan(env, {}, "plan_unknown")).toBeNull();
    expect(resolvePlan(env, {}, undefined)).toBeNull();
  });
});
