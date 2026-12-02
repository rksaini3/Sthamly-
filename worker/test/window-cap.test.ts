// Sthamly AI Worker: 5 ghante ki window ki ganit ke tests.
import { describe, expect, it } from "vitest";
import { capFor, WINDOW_MS, windowVerdict, type SpendRow } from "../src/window-cap";

const H = 60 * 60 * 1000;
const NOW = 1_000_000_000_000;

describe("capFor", () => {
  it("mahine ke credits ka 15%", () => {
    expect(capFor(1000)).toBe(150);
    expect(capFor(3000)).toBe(450);
    expect(capFor(12000)).toBe(1800);
  });
  it("free (0 credits) par cap 0", () => {
    expect(capFor(0)).toBe(0);
  });
});

describe("windowVerdict", () => {
  it("khali window mein kharch allowed", () => {
    expect(windowVerdict([], NOW, 30, 150)).toEqual({ ok: true });
  });
  it("cap ke andar allowed", () => {
    const rows: SpendRow[] = [{ at: NOW - H, amount: 100 }];
    expect(windowVerdict(rows, NOW, 50, 150)).toEqual({ ok: true });
  });
  it("cap paar ho to ruk, aur sahi retryAt", () => {
    // 100 kharch 4 ghante pehle, 40 kharch 1 ghante pehle. Cap 150, naya 30: 140+30 > 150.
    const rows: SpendRow[] = [
      { at: NOW - 4 * H, amount: 100 },
      { at: NOW - 1 * H, amount: 40 },
    ];
    const v = windowVerdict(rows, NOW, 30, 150);
    // Purana 100 khali hone par: 40+30 = 70 <= 150, to retry = purane kharch ka samay + 5 ghante
    expect(v).toEqual({ ok: false, retryAt: NOW - 4 * H + WINDOW_MS, cap: 150 });
  });
  it("5 ghante se purane kharch ginti mein nahi", () => {
    const rows: SpendRow[] = [{ at: NOW - 6 * H, amount: 500 }];
    expect(windowVerdict(rows, NOW, 100, 150)).toEqual({ ok: true });
  });
  it("cap 0 ho to seema lagu nahi (free)", () => {
    const rows: SpendRow[] = [{ at: NOW - H, amount: 999 }];
    expect(windowVerdict(rows, NOW, 999, 0)).toEqual({ ok: true });
  });
  it("needed hi cap se bada ho to bhi ruk, retry 5 ghante", () => {
    expect(windowVerdict([], NOW, 200, 150)).toEqual({ ok: false, retryAt: NOW + WINDOW_MS, cap: 150 });
  });
});
