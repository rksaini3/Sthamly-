// @vitest-environment jsdom
import { describe, expect, it, beforeEach } from "vitest";
import { buildSendText, isOnboardDone, markOnboardDone } from "./memoryOnboard";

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
