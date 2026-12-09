import { describe, expect, it } from "vitest";
import { averageMape, mapePct, parseActual, parseCreateRun } from "./forecast-runs";

describe("parseCreateRun", () => {
  it("sahi input", () => {
    const r = parseCreateRun({ label: " बिक्री ", method: "trend", predicted: [1, 2] });
    expect(r).toEqual({ ok: true, value: { label: "बिक्री", method: "trend", predicted: [1, 2] } });
  });
  it("galat method ya khali anumaan", () => {
    expect(parseCreateRun({ method: "magic", predicted: [1] }).ok).toBe(false);
    expect(parseCreateRun({ method: "avg", predicted: [] }).ok).toBe(false);
  });
});

describe("parseActual", () => {
  it("lambai utni hi honi chahiye", () => {
    expect(parseActual({ actual: [1, 2] }, 2).ok).toBe(true);
    expect(parseActual({ actual: [1] }, 2).ok).toBe(false);
  });
});

describe("mapePct", () => {
  it("sahi galti %", () => {
    // galti: |10-9|/10 = 10%, |20-22|/20 = 10% -> ausat 10%
    expect(mapePct([9, 22], [10, 20])).toBeCloseTo(10);
  });
  it("sab asli aankde zero ho to null", () => {
    expect(mapePct([1, 2], [0, 0])).toBeNull();
  });
});

describe("averageMape", () => {
  it("null chhod kar ausat", () => {
    expect(averageMape([10, null, 20])).toBeCloseTo(15);
    expect(averageMape([null])).toBeNull();
  });
});
