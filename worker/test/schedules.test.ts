// Shedule ki jaanch: sawaal aur samay. DB ka kaam is test mein nahi.
import { describe, expect, it } from "vitest";
import { MAX_AHEAD_MS, MAX_PROMPT_CHARS, MIN_LEAD_MS, validateScheduleInput } from "../src/schedules";

const NOW = Date.parse("2026-11-29T12:00:00Z");
const iso = (ms: number) => new Date(ms).toISOString();

describe("validateScheduleInput", () => {
  it("sahi sawaal aur bhavishya ka samay manzoor", () => {
    const r = validateScheduleInput({ prompt: "  आज का भाव?  ", run_at: iso(NOW + 60 * 60 * 1000) }, NOW);
    expect(r.prompt).toBe("आज का भाव?");
    expect(r.runAt.getTime()).toBe(NOW + 60 * 60 * 1000);
  });

  it("khaali ya gayab sawaal nahi", () => {
    expect(() => validateScheduleInput({ prompt: "   ", run_at: iso(NOW + MIN_LEAD_MS + 1000) }, NOW)).toThrow();
    expect(() => validateScheduleInput({ run_at: iso(NOW + MIN_LEAD_MS + 1000) }, NOW)).toThrow();
  });

  it("bahut lamba sawaal nahi", () => {
    const long = "क".repeat(MAX_PROMPT_CHARS + 1);
    expect(() => validateScheduleInput({ prompt: long, run_at: iso(NOW + MIN_LEAD_MS + 1000) }, NOW)).toThrow();
  });

  it("5 minute se kam ka samay nahi", () => {
    expect(() => validateScheduleInput({ prompt: "x", run_at: iso(NOW + MIN_LEAD_MS - 1000) }, NOW)).toThrow();
  });

  it("30 din se door ka samay nahi", () => {
    expect(() => validateScheduleInput({ prompt: "x", run_at: iso(NOW + MAX_AHEAD_MS + 1000) }, NOW)).toThrow();
  });

  it("galat tareekh ka string nahi", () => {
    expect(() => validateScheduleInput({ prompt: "x", run_at: "kal subah" }, NOW)).toThrow();
  });
});
