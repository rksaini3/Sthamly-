import { describe, expect, it } from "vitest";
import { MAX_READINGS, parseQuery, parseReadingsBody } from "./device-api";

const NOW = Date.parse("2026-12-08T10:00:00.000Z");

describe("parseReadingsBody", () => {
  it("bina time ke readings ka time 'abhi' (now) lega", () => {
    const r = parseReadingsBody({ readings: [{ value: 12.5 }] }, NOW);
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.value.device).toBe("device");
      expect(r.value.readings[0]).toEqual({ value: 12.5, recordedAt: "2026-12-08T10:00:00.000Z" });
    }
  });

  it("device ka naam aur ISO time sahi", () => {
    const r = parseReadingsBody(
      { device: "  Sensor 1 ", readings: [{ value: 3, at: "2026-12-08T09:30:00.000Z" }] },
      NOW,
    );
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.value.device).toBe("Sensor 1");
      expect(r.value.readings[0]?.recordedAt).toBe("2026-12-08T09:30:00.000Z");
    }
  });

  it("khali ya bahut lambi list galat", () => {
    expect(parseReadingsBody({ readings: [] }, NOW).ok).toBe(false);
    const many = Array.from({ length: MAX_READINGS + 1 }, () => ({ value: 1 }));
    expect(parseReadingsBody({ readings: many }, NOW).ok).toBe(false);
  });

  it("value number hi ho, string ya NaN nahi", () => {
    expect(parseReadingsBody({ readings: [{ value: "5" }] }, NOW).ok).toBe(false);
    expect(parseReadingsBody({ readings: [{ value: Number.NaN }] }, NOW).ok).toBe(false);
  });

  it("bahut purana ya bahut aage ka time nahi", () => {
    expect(parseReadingsBody({ readings: [{ value: 1, at: "2020-01-01T00:00:00Z" }] }, NOW).ok).toBe(false);
    expect(parseReadingsBody({ readings: [{ value: 1, at: "2030-01-01T00:00:00Z" }] }, NOW).ok).toBe(false);
  });

  it("device ka naam special chihnon ke saath nahi", () => {
    expect(parseReadingsBody({ device: "a'b", readings: [{ value: 1 }] }, NOW).ok).toBe(false);
  });
});

describe("parseQuery", () => {
  it("default device aur limit", () => {
    const q = parseQuery(new URL("https://x.test/v1/device/readings"));
    expect(q).toEqual({ ok: true, value: { device: "device", limit: 50 } });
  });
  it("limit 1 se 200 ke beech", () => {
    expect(parseQuery(new URL("https://x.test/v1/device/readings?limit=0")).ok).toBe(false);
    expect(parseQuery(new URL("https://x.test/v1/device/readings?limit=201")).ok).toBe(false);
    expect(parseQuery(new URL("https://x.test/v1/device/readings?limit=10")).ok).toBe(true);
  });
});
