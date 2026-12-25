// @vitest-environment jsdom
import { describe, expect, it, beforeEach } from "vitest";
import {
  ASK_AFTER_MS,
  SNOOZE_MS,
  buildSendText,
  isOnboardDone,
  markOnboardDone,
  shouldAskOnboard,
  snoozeOnboard,
  touchOnboardFirstSeen,
} from "./memoryOnboard";

const T0 = 1_800_000_000_000;

describe("buildSendText", () => {
  it("sawal active na ho to text jaisa hai", () => {
    expect(buildSendText("मेरी दुकान दिल्ली में है", false)).toBe("मेरी दुकान दिल्ली में है");
  });
  it("sawal active ho to 'याद रखो:' lagta hai", () => {
    expect(buildSendText("मेरी दुकान दिल्ली में है", true)).toBe("याद रखो: मेरी दुकान दिल्ली में है");
  });
  it("skip shabd par kuch save nahi hota", () => {
    expect(buildSendText("छोड़ें", true)).toBe("छोड़ें");
    expect(buildSendText("skip", true)).toBe("skip");
  });
});

describe("onboarding flag", () => {
  beforeEach(() => window.localStorage.clear());
  it("pehle done nahi, markOnboardDone ke baad done", () => {
    expect(isOnboardDone()).toBe(false);
    markOnboardDone();
    expect(isOnboardDone()).toBe(true);
  });
});

describe("sawal kab dikhe", () => {
  beforeEach(() => window.localStorage.clear());
  it("pehle din sawal nahi, do din baad haan", () => {
    touchOnboardFirstSeen(T0);
    expect(shouldAskOnboard(T0 + 1000)).toBe(false);
    expect(shouldAskOnboard(T0 + ASK_AFTER_MS - 1)).toBe(false);
    expect(shouldAskOnboard(T0 + ASK_AFTER_MS)).toBe(true);
  });
  it("pehli baar ka samay ek hi baar note hota hai", () => {
    touchOnboardFirstSeen(T0);
    touchOnboardFirstSeen(T0 + 5 * ASK_AFTER_MS);
    expect(shouldAskOnboard(T0 + ASK_AFTER_MS)).toBe(true);
  });
  it("'अभी नहीं' ke baad chup, snooze khatam hone par dobara", () => {
    touchOnboardFirstSeen(T0);
    const later = T0 + ASK_AFTER_MS;
    snoozeOnboard(later);
    expect(shouldAskOnboard(later + 1000)).toBe(false);
    expect(shouldAskOnboard(later + SNOOZE_MS - 1)).toBe(false);
    expect(shouldAskOnboard(later + SNOOZE_MS)).toBe(true);
    expect(isOnboardDone()).toBe(false);
  });
  it("jawab ya 'छोड़ें' ke baad kabhi nahi poochha", () => {
    touchOnboardFirstSeen(T0);
    markOnboardDone();
    expect(shouldAskOnboard(T0 + 365 * ASK_AFTER_MS)).toBe(false);
  });
  it("purana v1 'done' flag ho to sawal nahi", () => {
    window.localStorage.setItem("sthamly.memOnboard.v1", "done");
    touchOnboardFirstSeen(T0);
    expect(shouldAskOnboard(T0 + 10 * ASK_AFTER_MS)).toBe(false);
  });
});
