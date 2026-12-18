import { describe, expect, it } from "vitest";
import { blockedOnApiHost, isApiHostPath } from "../src/api-host";

describe("api.sthamly.com ka pehra", () => {
  it("/v1 aur /health allowed; baaki paths band", () => {
    expect(isApiHostPath("/v1/optimize/knapsack")).toBe(true);
    expect(isApiHostPath("/v1/device/readings")).toBe(true);
    expect(isApiHostPath("/health")).toBe(true);
    expect(isApiHostPath("/api/chat")).toBe(false);
    expect(isApiHostPath("/api/keys")).toBe(false);
    expect(isApiHostPath("/v1")).toBe(false);
  });

  it("sirf api host par pehra lagta hai, main domain par nahi", () => {
    expect(blockedOnApiHost(new URL("https://api.sthamly.com/api/chat"))).toBe(true);
    expect(blockedOnApiHost(new URL("https://api.sthamly.com/v1/optimize/route"))).toBe(false);
    expect(blockedOnApiHost(new URL("https://sthamly.com/api/chat"))).toBe(false);
  });
});
