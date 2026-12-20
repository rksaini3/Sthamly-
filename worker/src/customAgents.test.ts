import { describe, expect, it } from "vitest";
import { cleanAgentName, customAgentLimit, isCustomAgentId } from "./customAgents";

describe("custom agents", () => {
  it("plan ke hisaab se limit", () => {
    expect(customAgentLimit("free")).toBe(2);
    expect(customAgentLimit("plus")).toBe(2);
    expect(customAgentLimit("pro")).toBeNull();
    expect(customAgentLimit("super")).toBeNull();
  });

  it("naam saaf hota hai aur khaali naam rokta hai", () => {
    expect(cleanAgentName("  मेरा   एजेंट ")).toBe("मेरा एजेंट");
    expect(() => cleanAgentName("   ")).toThrow();
  });

  it("ID UUID hona chahiye", () => {
    expect(isCustomAgentId("9540d3d9-b684-4515-9f41-d4e39ffea0a1")).toBe(true);
    expect(isCustomAgentId("abc")).toBe(false);
  });
});
