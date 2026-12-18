import { describe, expect, it } from "vitest";
import { API_CALL_INR, parseCap } from "../src/spend-cap";

describe("sadasya ki ₹ seema", () => {
  it("khali ya 0 se badi sahi seema; galat par error", () => {
    expect(parseCap(null)).toBeNull();
    expect(parseCap(500)).toBe(500);
    expect(parseCap(99.999)).toBe(100);
    expect(() => parseCap(-1)).toThrow();
    expect(() => parseCap("500")).toThrow();
    expect(() => parseCap(2_000_000)).toThrow();
  });

  it("API call ka ₹ daam 0.20", () => {
    expect(API_CALL_INR).toBe(0.2);
  });
});
