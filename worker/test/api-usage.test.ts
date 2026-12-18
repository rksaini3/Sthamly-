import { describe, expect, it } from "vitest";
import { monthStartDay, monthlyApiCapFor } from "../src/api-usage";

describe("API calls ki mahine ki limit", () => {
  it("sirf pro aur super ko mahine ki limit; baaki par null", () => {
    expect(monthlyApiCapFor("pro")).toBe(5000);
    expect(monthlyApiCapFor("super")).toBe(20000);
    expect(monthlyApiCapFor("free")).toBeNull();
    expect(monthlyApiCapFor("plus")).toBeNull();
  });

  it("mahine ka pehla din UTC se, do ankon ke saath", () => {
    expect(monthStartDay(new Date("2026-12-18T14:00:00+05:30"))).toBe("2026-12-01");
    expect(monthStartDay(new Date("2027-01-31T23:59:00Z"))).toBe("2027-01-01");
  });
});
