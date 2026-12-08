import { describe, expect, it } from "vitest";
import { MAX_STOPS, nearestNeighbour, optimizeRoute, parseStops, routeLength, twoOpt, type Stop } from "./routeOptimizer";

describe("parseStops", () => {
  it("naam, x, y aur sirf x, y dono lete hain; khaali line chhodte hain", () => {
    const r = parseStops("घर, 0, 0\n\n5, 0\n");
    expect(r.errors).toEqual([]);
    expect(r.stops).toHaveLength(2);
    expect(r.stops[0]).toEqual({ name: "घर", x: 0, y: 0 });
    expect(r.stops[1]?.x).toBe(5);
  });

  it("galat line par error deta hai", () => {
    const r = parseStops("abc, x, y\n1, 2, 3, 4");
    expect(r.errors.length).toBe(2);
    expect(r.stops).toHaveLength(0);
  });

  it(`${MAX_STOPS} se zyada stop par error`, () => {
    const text = Array.from({ length: MAX_STOPS + 1 }, (_, i) => `${i}, 0`).join("\n");
    expect(parseStops(text).errors.length).toBe(1);
  });
});

describe("route", () => {
  // Chaar kone wale chaukor: sabse chhota loop perimeter hai (4 x 10 = 40).
  const square: Stop[] = [
    { name: "A", x: 0, y: 0 },
    { name: "C", x: 10, y: 10 },
    { name: "B", x: 10, y: 0 },
    { name: "D", x: 0, y: 10 },
  ];

  it("2-opt kabhi lambai nahi badhata", () => {
    const start = nearestNeighbour(square);
    const best = twoOpt(start, square);
    expect(routeLength(best, square)).toBeLessThanOrEqual(routeLength(start, square) + 1e-9);
  });

  it("chaukor ka rasta perimeter (40) tak pahunchta hai", () => {
    const r = optimizeRoute(square);
    expect(r).not.toBeNull();
    expect(r!.bestLength).toBeCloseTo(40, 6);
  });

  it("order mein har stop ek hi baar aata hai", () => {
    const r = optimizeRoute(square)!;
    expect([...r.order].sort()).toEqual([0, 1, 2, 3]);
  });

  it("ek stop par null", () => {
    expect(optimizeRoute([{ name: "A", x: 0, y: 0 }])).toBeNull();
  });
});
