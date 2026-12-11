import { describe, expect, it } from "vitest";
import { clearAskIntent } from "./intent";

describe("clearAskIntent (tasveer ke sawal)", () => {
  it("'इस तस्वीर के बारे में बताओ' sawal hai, edit nahi", () => {
    expect(clearAskIntent("इस तस्वीर के बारे में बताओ")).toBe(true);
  });
  it("'इस तस्वीर को देखो' aur saaraansh sawal hain", () => {
    expect(clearAskIntent("इस तस्वीर को देखो")).toBe(true);
    expect(clearAskIntent("इसका सारांश दो")).toBe(true);
  });
  it("banane wala shabd ho to sawal nahi", () => {
    expect(clearAskIntent("इस तस्वीर को बताओ और उसका पोस्टर बनाओ")).toBe(false);
  });
});
