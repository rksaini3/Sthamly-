import { describe, expect, it } from "vitest";
import { parseAppReview } from "./app-review";

describe("parseAppReview", () => {
  it("accepts a rating from 1 to 5 with an optional comment", () => {
    expect(parseAppReview(JSON.stringify({ rating: 4, comment: "  बढ़िया ऐप  " }))).toEqual({
      rating: 4,
      comment: "बढ़िया ऐप",
    });
    expect(parseAppReview(JSON.stringify({ rating: 5 }))).toEqual({ rating: 5, comment: null });
  });

  it("turns an empty or spaces-only comment into null", () => {
    expect(parseAppReview(JSON.stringify({ rating: 3, comment: "   " }))).toEqual({
      rating: 3,
      comment: null,
    });
  });

  it.each([
    ["missing rating", "{}"],
    ["zero", JSON.stringify({ rating: 0 })],
    ["six", JSON.stringify({ rating: 6 })],
    ["fraction", JSON.stringify({ rating: 3.5 })],
    ["string rating", JSON.stringify({ rating: "5" })],
    ["array body", "[]"],
    ["bad json", "{rating:"],
    ["comment not string", JSON.stringify({ rating: 4, comment: 12 })],
    ["comment too long", JSON.stringify({ rating: 4, comment: "क".repeat(501) })],
  ])("rejects %s", (_label, raw) => {
    expect(() => parseAppReview(raw)).toThrow();
  });
});
