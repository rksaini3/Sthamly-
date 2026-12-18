import { describe, expect, it } from "vitest";
import { minuteAllowed, PER_MINUTE_LIMIT, parseKnapsackBody, parseRouteBody, parseScheduleBody } from "../src/routes/optimize-api";
import { randomKey, sha256Hex } from "../src/optimizer/keys";

describe("optimize API validation", () => {
  it("route: 2 se kam stops galat, geo lat range galat", () => {
    expect(parseRouteBody({ stops: [{ x: 1, y: 1 }] }).ok).toBe(false);
    expect(parseRouteBody({ stops: [{ x: 28, y: 77 }, { x: 100, y: 10 }], metric: "geo" }).ok).toBe(false);
    expect(parseRouteBody({ stops: [{ x: 28, y: 77 }, { x: 19, y: 72 }], metric: "geo" }).ok).toBe(true);
  });

  it("route: metric galat ho to error", () => {
    expect(parseRouteBody({ stops: [{ x: 1, y: 1 }, { x: 2, y: 2 }], metric: "road" }).ok).toBe(false);
  });

  it("knapsack: budget aur cost ki seema", () => {
    expect(parseKnapsackBody({ items: [{ cost: 10, value: 5 }], budget: -1 }).ok).toBe(false);
    expect(parseKnapsackBody({ items: [{ cost: 0, value: 5 }], budget: 10 }).ok).toBe(false);
    expect(parseKnapsackBody({ items: [{ cost: 10, value: 5 }], budget: 10 }).ok).toBe(true);
  });

  it("schedule: machine 1 se shuru, time ank", () => {
    expect(parseScheduleBody({ jobs: [[{ machine: 0, time: 3 }]] }).ok).toBe(false);
    expect(parseScheduleBody({ jobs: [[{ machine: 1, time: 2.5 }]] }).ok).toBe(false);
    expect(parseScheduleBody({ jobs: [[{ machine: 1, time: 3 }, { machine: 2, time: 2 }]] }).ok).toBe(true);
  });
});

describe("API key", () => {
  it("key ka format sk_sthamly_ + 48 hex, aur hash stable", async () => {
    const k = randomKey();
    expect(k).toMatch(/^sk_sthamly_[0-9a-f]{48}$/);
    expect(await sha256Hex(k)).toBe(await sha256Hex(k));
    expect(randomKey()).not.toBe(k);
  });
});

describe("per-minute limit", () => {
  function fakeState() {
    const m = new Map<string, string>();
    return {
      get: async (k: string) => m.get(k) ?? null,
      put: async (k: string, v: string) => void m.set(k, v),
    };
  }

  it("ek minute mein limit tak allow, phir band; agle minute reset", async () => {
    const st = fakeState();
    const t0 = 1_700_000_000_000;
    for (let i = 0; i < PER_MINUTE_LIMIT; i++) {
      expect(await minuteAllowed(st, "k1", t0)).toBe(true);
    }
    expect(await minuteAllowed(st, "k1", t0)).toBe(false);
    expect(await minuteAllowed(st, "k1", t0 + 60_000)).toBe(true);
  });

  it("alag key ki ginti alag hai", async () => {
    const st = fakeState();
    const t0 = 1_700_000_000_000;
    for (let i = 0; i < PER_MINUTE_LIMIT; i++) await minuteAllowed(st, "k1", t0);
    expect(await minuteAllowed(st, "k2", t0)).toBe(true);
  });
});
