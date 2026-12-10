import { describe, expect, it } from "vitest";
import { dateNote } from "./chat";

describe("dateNote", () => {
  it("IST ki sahi tareekh deta hai, UTC ki raat ke samay bhi", () => {
    // 2026-12-10 18:30 UTC = 2026-12-11 00:00 IST
    const note = dateNote("en", new Date("2026-12-10T18:30:00Z"));
    expect(note).toContain("11 December 2026");
    expect(note).toContain("India time");
  });

  it("Hindi mein saal 2026 aur 'कोई दूसरा साल मत मानें' hota hai", () => {
    const note = dateNote("hi", new Date("2026-12-10T06:00:00Z"));
    expect(note).toContain("2026");
    expect(note).toContain("कोई दूसरा साल मत मानें");
  });
});
