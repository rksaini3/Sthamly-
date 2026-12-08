import { describe, expect, it } from "vitest";
import { forecast, parseSeries } from "./forecast";

describe("parseSeries", () => {
  it("har line ka aakhri number, galat line error", () => {
    const r = parseSeries("10\n20, 30\n\nabc");
    expect(r.values).toEqual([10, 30]);
    expect(r.errors).toHaveLength(1);
  });
});

describe("forecast", () => {
  it("kam aankde ho to null", () => {
    expect(forecast([1, 2, 3], 3, null)).toBeNull();
  });

  it("sab barabar ho to pichhla aankda, galti 0", () => {
    const r = forecast([5, 5, 5, 5, 5, 5], 2, null);
    expect(r?.method).toBe("naive");
    expect(r?.next).toEqual([5, 5]);
    expect(r?.backtestMapePct).toBe(0);
  });

  it("seedhi rekha ko trend chunta hai aur agle aankde sahi", () => {
    const r = forecast([1, 2, 3, 4, 5, 6, 7, 8], 3, null);
    expect(r?.method).toBe("trend");
    expect(r?.next[0]).toBeCloseTo(9);
    expect(r?.next[1]).toBeCloseTo(10);
    expect(r?.next[2]).toBeCloseTo(11);
    expect(r?.backtestMapePct).toBeCloseTo(0);
  });

  it("stock kab khatam hoga, ginti period mein", () => {
    // agle anumaan: 9, 10, 11, 12, 13 ; sanchay 9, 19, 30 -> stock 20 par period 3
    const r = forecast([1, 2, 3, 4, 5, 6, 7, 8], 5, 20);
    expect(r?.stockOutAt).toBe(3);
  });

  it("stock kabhi khatam na ho to null", () => {
    const r = forecast([1, 2, 3, 4, 5, 6, 7, 8], 2, 1000);
    expect(r?.stockOutAt).toBeNull();
  });

  it("asli aankda zero ho to galti % nahi nikalta, pichhle hisse mein 0 se bhaag nahi", () => {
    const r = forecast([0, 0, 0, 0, 5], 1, null);
    // pichhle hisse ka asli aankda 5 hai, is liye % 100 aata hai (anumaan 0)
    expect(r?.backtestMapePct).toBeCloseTo(100);
    const z = forecast([0, 0, 0, 0, 0], 1, null);
    expect(z?.backtestMapePct).toBeNull();
  });

  it("negative anumaan nahi jab sab aankde positive ho", () => {
    const r = forecast([10, 8, 6, 4, 2, 1], 4, null);
    expect(r?.next.every((v) => v >= 0)).toBe(true);
  });
});
