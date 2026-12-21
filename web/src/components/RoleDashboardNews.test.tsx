// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { readPrefs, writePrefs } from "../lib/prefs";

describe("news on/off pref", () => {
  it("band karke save hota hai aur wapas chalu bhi", () => {
    localStorage.clear();
    expect(readPrefs().showNews).toBe(true);
    writePrefs({ ...readPrefs(), showNews: false });
    expect(readPrefs().showNews).toBe(false);
    writePrefs({ ...readPrefs(), showNews: true });
    expect(readPrefs().showNews).toBe(true);
  });
});
