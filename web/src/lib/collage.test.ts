import { describe, expect, it } from "vitest";
import { gridFor, MAX_COLLAGE_IMAGES } from "./collage";

describe("gridFor", () => {
  it("2 tasveerein: 2 column, 1 row", () => {
    expect(gridFor(2)).toEqual({ cols: 2, rows: 1 });
  });
  it("3 tasveerein: 2x2 grid", () => {
    expect(gridFor(3)).toEqual({ cols: 2, rows: 2 });
  });
  it("max se zyada nahi", () => {
    expect(gridFor(10)).toEqual({ cols: 2, rows: 2 });
    expect(MAX_COLLAGE_IMAGES).toBe(4);
  });
});
