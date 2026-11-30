import { describe, expect, it } from "vitest";
import { parseReserveBody, reserveDaily } from "../src/daily-limiter";

describe("reserveDaily (rozana ginti)", () => {
  it("pehla call allowed, count 1", () => {
    expect(reserveDaily(null, "2026-11-30", 3)).toEqual({
      allowed: true,
      next: { day: "2026-11-30", count: 1 },
    });
  });

  it("limit tak allowed, uske baad band", () => {
    let cur: { day: string; count: number } | null = null;
    const results: boolean[] = [];
    for (let i = 0; i < 5; i++) {
      const r = reserveDaily(cur, "2026-11-30", 3);
      results.push(r.allowed);
      cur = r.next;
    }
    expect(results).toEqual([true, true, true, false, false]);
    expect(cur?.count).toBe(3);
  });

  it("din badalte hi ginti 0 se shuru", () => {
    const r = reserveDaily({ day: "2026-11-30", count: 3 }, "2026-12-01", 3);
    expect(r.allowed).toBe(true);
    expect(r.next).toEqual({ day: "2026-12-01", count: 1 });
  });

  it("limit par count nahi badhta", () => {
    const r = reserveDaily({ day: "2026-11-30", count: 2 }, "2026-11-30", 2);
    expect(r.allowed).toBe(false);
    expect(r.next.count).toBe(2);
  });
});

describe("parseReserveBody", () => {
  it("sahi body", () => {
    expect(parseReserveBody({ day: "2026-11-30", limit: 3 })).toEqual({ day: "2026-11-30", limit: 3 });
  });
  it("galat din, limit ya type", () => {
    expect(parseReserveBody({ day: "30-11-2026", limit: 3 })).toBeNull();
    expect(parseReserveBody({ day: "2026-11-30", limit: 0 })).toBeNull();
    expect(parseReserveBody({ day: "2026-11-30", limit: 2.5 })).toBeNull();
    expect(parseReserveBody({ day: "2026-11-30", limit: 99999 })).toBeNull();
    expect(parseReserveBody(null)).toBeNull();
  });
});
