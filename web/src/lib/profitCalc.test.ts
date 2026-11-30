import { describe, expect, it } from "vitest";
import { calcProfit, profitNoteText } from "./profitCalc";

describe("profit calculator", () => {
  it("GST 0%, bina commission aur shipping", () => {
    const r = calcProfit({ cost: 80, sell: 100, commissionPct: 0, shipping: 0, gstPct: 0 });
    expect(r.netProfit).toBe(20);
    expect(r.marginPct).toBe(20);
    expect(r.gstAmount).toBe(0);
  });

  it("GST 18% sahit bikri se aadhar daam nikalta hai", () => {
    const r = calcProfit({ cost: 100, sell: 118, commissionPct: 0, shipping: 0, gstPct: 18 });
    expect(r.sellBeforeGst).toBe(100);
    expect(r.gstAmount).toBe(18);
    expect(r.netProfit).toBe(0);
  });

  it("commission aur shipping ghatate hain", () => {
    const r = calcProfit({ cost: 200, sell: 300, commissionPct: 10, shipping: 30, gstPct: 0 });
    expect(r.commission).toBe(30);
    expect(r.netProfit).toBe(40);
    expect(r.marginPct).toBe(13.3);
  });

  it("bikri 0 par margin 0", () => {
    const r = calcProfit({ cost: 0, sell: 0, commissionPct: 0, shipping: 0, gstPct: 5 });
    expect(r.marginPct).toBe(0);
  });

  it("note text mein mukhya aankde", () => {
    const input = { cost: 200, sell: 300, commissionPct: 10, shipping: 30, gstPct: 0 as const };
    const text = profitNoteText("Meesho", input, calcProfit(input));
    expect(text).toContain("Meesho");
    expect(text).toContain("₹40");
  });
});

describe("GST exclusive mode", () => {
  it("exclusive: aadhar daam nahi badlega, grahak GST deta hai", () => {
    const r = calcProfit({ cost: 60, sell: 100, commissionPct: 0, shipping: 0, gstPct: 18, gstMode: "exclusive" });
    expect(r.sellBeforeGst).toBe(100);
    expect(r.gstAmount).toBe(18);
    expect(r.customerPays).toBe(118);
    expect(r.netProfit).toBe(40);
  });
  it("inclusive default pehle jaisa", () => {
    const r = calcProfit({ cost: 60, sell: 118, commissionPct: 0, shipping: 0, gstPct: 18 });
    expect(r.sellBeforeGst).toBe(100);
    expect(r.customerPays).toBe(118);
  });
});
