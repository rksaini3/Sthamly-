import { describe, expect, it } from "vitest";
import { needsLiveInfo } from "./web-grounding";

describe("needsLiveInfo: current-info questions trigger live search", () => {
  it("catches the UP scheme question that used to get 'I don't know'", () => {
    expect(needsLiveInfo("Sthamly Up cm kamal yojna jante ho ki nhi")).toBe(true);
    expect(needsLiveInfo("2026 ke updated yojna ke baren me btao")).toBe(true);
    expect(needsLiveInfo("मुख्यमंत्री योजना की पात्रता क्या है")).toBe(true);
  });

  it("catches a bare year and government scheme wording", () => {
    expect(needsLiveInfo("2026 के नए नियम क्या हैं")).toBe(true);
    expect(needsLiveInfo("sarkari scheme apply kaise kare")).toBe(true);
  });

  it("does not trigger on plain conversation", () => {
    expect(needsLiveInfo("मेरा नाम राहुल है")).toBe(false);
    expect(needsLiveInfo("explain recursion in simple words")).toBe(false);
  });
});
