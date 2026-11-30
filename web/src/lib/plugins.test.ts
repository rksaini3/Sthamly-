// Plugin ke hisaab ki jaanch.
import { describe, expect, it } from "vitest";
import {
  calcBill,
  calcChange,
  calcDiscount,
  calcGst,
  calcInterest,
  calcMargin,
  calcPriceChange,
  convertUnit,
  parseEnabled,
  PLUGINS,
  calcCommission,
  calcDayBook,
  calcOriginalPrice,
  calcQtyPrice,
  comparePacks,
  pluginsForRole,
} from "./plugins";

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

describe("naye tools", () => {
  it("bill ka kul aur lines", () => {
    expect(calcBill([{ qty: 2, price: 50 }, { qty: 1, price: 25.5 }])).toEqual({ total: 125.5, lines: 2 });
    expect(calcBill([{ qty: 0, price: 50 }])).toEqual({ total: 0, lines: 0 });
  });

  it("chhutte paise: wapas ya aur chahiye", () => {
    expect(calcChange(235, 500)).toEqual({ change: 265, short: 0 });
    expect(calcChange(235, 200)).toEqual({ change: 0, short: 35 });
  });

  it("unit badalna, galat jodi par null", () => {
    expect(convertUnit(1, "kg", "g")).toBe(1000);
    expect(convertUnit(500, "ml", "l")).toBe(0.5);
    expect(convertUnit(1, "dozen", "piece")).toBe(12);
    expect(convertUnit(1, "kg", "ml")).toBeNull();
  });

  it("daam mein badlaav", () => {
    expect(calcPriceChange(100, 120)).toEqual({ diff: 20, pct: 20 });
    expect(calcPriceChange(0, 5)).toEqual({ diff: 5, pct: 0 });
  });

  it("udhaar ka byaaj", () => {
    expect(calcInterest(10000, 2, 3)).toEqual({ interest: 600, total: 10600 });
  });
});

describe("dukan ke tools", () => {
  it("kamishan", () => {
    expect(calcCommission(5000, 2)).toEqual({ commission: 100, net: 4900 });
  });

  it("din ka hisaab, ghaata bhi", () => {
    expect(calcDayBook(8500, 1200)).toEqual({ net: 7300 });
    expect(calcDayBook(500, 800)).toEqual({ net: -300 });
  });

  it("vazan ke hisaab se daam", () => {
    expect(calcQtyPrice(60, 250)).toBe(15);
  });

  it("sasta pack", () => {
    expect(comparePacks({ grams: 1000, price: 80 }, { grams: 500, price: 45 })).toEqual({
      perKgA: 80,
      perKgB: 90,
      cheaper: "a",
    });
    expect(comparePacks({ grams: 0, price: 80 }, { grams: 500, price: 45 })).toBeNull();
  });

  it("asli daam chhoot se pehle", () => {
    expect(calcOriginalPrice(450, 10)).toBe(500);
    expect(calcOriginalPrice(450, 100)).toBeNull();
  });
});

describe("rol ke hisaab se tool", () => {
  it("har tool ka kam se kam ek rol", () => {
    for (const p of PLUGINS) expect(p.roles.length).toBeGreaterThan(0);
  });

  it("seller ko GST aur margin dikhta hai, bill nahi", () => {
    const ids = pluginsForRole("seller").map((p) => p.id);
    expect(ids).toContain("gst");
    expect(ids).toContain("margin");
    expect(ids).not.toContain("bill");
  });

  it("all par sab tool", () => {
    expect(pluginsForRole("all")).toHaveLength(PLUGINS.length);
  });
});
