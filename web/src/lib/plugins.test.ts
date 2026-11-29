// Plugin ke hisaab ki jaanch.
import { describe, expect, it } from "vitest";
import { calcDiscount, calcGst, calcMargin, parseEnabled, PLUGINS } from "./plugins";

describe("calcGst", () => {
  it("bina tax ki rakam par tax jodta hai", () => {
    const r = calcGst(1000, 18, "add");
    expect(r).toEqual({ base: 1000, tax: 180, total: 1180, cgst: 90, sgst: 90 });
  });

  it("tax wali rakam se base nikalta hai", () => {
    const r = calcGst(1180, 18, "remove");
    expect(r.base).toBe(1000);
    expect(r.tax).toBe(180);
    expect(r.total).toBe(1180);
  });
});

describe("calcMargin", () => {
  it("mundi aur munafa sahi", () => {
    expect(calcMargin(80, 100)).toEqual({ profit: 20, marginPct: 20 });
  });

  it("bechne ka daam zero ho to mundi zero", () => {
    expect(calcMargin(50, 0).marginPct).toBe(0);
  });
});

describe("calcDiscount", () => {
  it("10% chhoot par final aur bachat", () => {
    expect(calcDiscount(250, 10)).toEqual({ final: 225, saved: 25 });
  });
});

describe("parseEnabled", () => {
  it("khaali ho to sab chalu", () => {
    expect(parseEnabled(null)).toEqual(Object.fromEntries(PLUGINS.map((p) => [p.id, true])));
  });

  it("galat JSON ho to sab chalu", () => {
    expect(parseEnabled("{x")).toEqual(Object.fromEntries(PLUGINS.map((p) => [p.id, true])));
  });

  it("sirf boolean value padhi jaati hai", () => {
    const r = parseEnabled(JSON.stringify({ gst: false, margin: "yes" }));
    expect(r.gst).toBe(false);
    expect(r.margin).toBe(true);
  });
});
