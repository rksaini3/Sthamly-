import { describe, expect, it } from "vitest";
import { parseInsights } from "./insights";

describe("parseInsights", () => {
  it("sahi JSON ko saaf shakl mein badalta hai", () => {
    const out = parseInsights(
      '```json\n{"title":"Business","summary":"Chhota shuru karein.","key_points":["ग्राहक समझें", "  "],"next_steps":["MVP"],"insights":[]}\n```',
    );
    expect(out.title).toBe("Business");
    expect(out.key_points).toEqual(["ग्राहक समझें"]);
    expect(out.next_steps).toEqual(["MVP"]);
    expect(out.insights).toEqual([]);
  });

  it("list ki limit lagati hai", () => {
    const many = Array.from({ length: 10 }, (_, i) => `बात ${i}`);
    const out = parseInsights(JSON.stringify({ summary: "सार", key_points: many, next_steps: many, insights: many }));
    expect(out.key_points.length).toBe(6);
    expect(out.next_steps.length).toBe(5);
    expect(out.insights.length).toBe(3);
  });

  it("summary na ho to error", () => {
    expect(() => parseInsights('{"title":"x"}')).toThrow();
  });

  it("JSON na ho to error", () => {
    expect(() => parseInsights("ये JSON नहीं है")).toThrow();
  });
});
