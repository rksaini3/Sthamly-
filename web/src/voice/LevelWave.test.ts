import { describe, expect, it } from "vitest";
import { wavePath } from "./LevelWave";

// Path ke x,y nikalta hai.
function points(d: string): Array<[number, number]> {
  return d
    .split(/[ML]/)
    .map((p) => p.trim())
    .filter((p) => p.length > 0)
    .map((p) => {
      const [x, y] = p.split(" ").map(Number);
      return [x ?? 0, y ?? 0] as [number, number];
    });
}

describe("wavePath", () => {
  it("shuru M se, phir L; poore 81 points", () => {
    const d = wavePath(0.5, 0);
    expect(d.startsWith("M")).toBe(true);
    expect(points(d).length).toBe(81);
  });

  it("kinare par lehar patli (taper), beech mein zyada", () => {
    const pts = points(wavePath(1, 0.3));
    const mid = 20;
    const first = Math.abs((pts[0]?.[1] ?? mid) - mid);
    const center = Math.abs((pts[40]?.[1] ?? mid) - mid);
    expect(first).toBeLessThan(0.01);
    expect(center).toBeGreaterThan(first);
  });

  it("amp badhne par lehar bhi badi", () => {
    const small = points(wavePath(0.2, 1)).map((p) => Math.abs(p[1] - 20)).reduce((a, b) => Math.max(a, b), 0);
    const big = points(wavePath(1, 1)).map((p) => Math.abs(p[1] - 20)).reduce((a, b) => Math.max(a, b), 0);
    expect(big).toBeGreaterThan(small);
  });

  it("samay badalne par shape badalti hai (chalti hai)", () => {
    expect(wavePath(0.8, 0)).not.toBe(wavePath(0.8, 1));
  });
});
