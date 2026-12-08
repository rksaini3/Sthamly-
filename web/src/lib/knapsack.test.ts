import { describe, expect, it } from "vitest";
import { parseKnapItems, solveKnapsack, type KnapItem } from "./knapsack";

function brute(items: KnapItem[], budget: number): number {
  let best = 0;
  const n = items.length;
  for (let m = 0; m < 1 << n; m++) {
    let c = 0, v = 0;
    for (let i = 0; i < n; i++) if (m & (1 << i)) { c += items[i]!.cost; v += items[i]!.value; }
    if (c <= budget && v > best) best = v;
  }
  return best;
}

describe("knapsack", () => {
  it("parse: galat line par error", () => {
    const r = parseKnapItems("a, 10, 5\nb, x, 3");
    expect(r.items).toHaveLength(1);
    expect(r.errors.length).toBe(1);
  });

  it("chhota udaharan: budget 50 par sahi chunav", () => {
    const items: KnapItem[] = [
      { name: "A", cost: 10, value: 60 },
      { name: "B", cost: 20, value: 100 },
      { name: "C", cost: 30, value: 120 },
    ];
    const r = solveKnapsack(items, 50)!;
    expect(r.value).toBe(220);
    expect(r.cost).toBeLessThanOrEqual(50);
  });

  it("DP brute force se barabar (random chhote case)", () => {
    let seed = 99;
    const rnd = () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);
    for (let t = 0; t < 30; t++) {
      const items: KnapItem[] = Array.from({ length: 8 }, (_, i) => ({ name: `i${i}`, cost: 1 + Math.floor(rnd() * 20), value: Math.floor(rnd() * 50) }));
      const budget = 5 + Math.floor(rnd() * 60);
      const r = solveKnapsack(items, budget)!;
      expect(r.value).toBe(brute(items, budget));
      expect(r.cost).toBeLessThanOrEqual(budget);
    }
  });

  it("budget 0 ya seema ke bahar null", () => {
    expect(solveKnapsack([{ name: "a", cost: 5, value: 1 }], -1)).toBeNull();
  });
});
