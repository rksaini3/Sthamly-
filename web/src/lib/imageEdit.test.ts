import { describe, expect, it } from "vitest";
import { centerCropRect, fitSize } from "./imageEdit";

describe("centerCropRect", () => {
  it("wide image ko 1:1 mein center crop karta hai", () => {
    expect(centerCropRect(1600, 900, 1, 1)).toEqual({ sx: 350, sy: 0, sw: 900, sh: 900 });
  });

  it("square image ko 9:16 mein upar-neeche se crop karta hai", () => {
    const r = centerCropRect(1000, 1000, 9, 16);
    expect(r.sh).toBe(1000);
    expect(r.sw).toBe(563);
    expect(r.sy).toBe(0);
  });

  it("jo ratio pehle se hai usme kuch nahi katta", () => {
    expect(centerCropRect(800, 600, 4, 3)).toEqual({ sx: 0, sy: 0, sw: 800, sh: 600 });
  });
});

describe("fitSize", () => {
  it("chhoti tasveer ka size nahi badalta", () => {
    expect(fitSize(500, 400, 1080)).toEqual({ width: 500, height: 400 });
  });

  it("badi tasveer ko maxSide tak ghataata hai", () => {
    expect(fitSize(4000, 2000, 1080)).toEqual({ width: 1080, height: 540 });
  });
});
