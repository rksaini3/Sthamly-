import { describe, expect, it } from "vitest";
import { canonicalRedirectFor } from "./canonicalOrigin";

describe("canonicalRedirectFor", () => {
  it("apex par www wala URL, path aur query ke saath", () => {
    expect(canonicalRedirectFor("https://sthamly.com/chat?code=abc#x")).toBe("https://www.sthamly.com/chat?code=abc#x");
  });
  it("www par ya localhost par kuch nahi", () => {
    expect(canonicalRedirectFor("https://www.sthamly.com/chat")).toBeNull();
    expect(canonicalRedirectFor("http://localhost:5173/chat")).toBeNull();
  });
  it("galat URL par null", () => {
    expect(canonicalRedirectFor("not a url")).toBeNull();
  });
});
