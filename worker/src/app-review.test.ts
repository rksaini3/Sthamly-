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

import { parseVisibility } from "./app-review";

describe("parseVisibility", () => {
  const id = "3f2b8c1e-9a4d-4b7e-8f10-2c5d6e7f8a9b";
  it("accepts a uuid and a boolean", () => {
    expect(parseVisibility(JSON.stringify({ id, is_public: true }))).toEqual({ id, is_public: true });
  });
  it.each([
    ["non-uuid id", JSON.stringify({ id: "abc", is_public: true })],
    ["string flag", JSON.stringify({ id, is_public: "true" })],
    ["missing flag", JSON.stringify({ id })],
    ["bad json", "{"],
  ])("rejects %s", (_label, raw) => {
    expect(() => parseVisibility(raw)).toThrow();
  });
});
