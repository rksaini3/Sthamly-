import { describe, expect, it } from "vitest";
import { classifierWindow } from "./planner";

describe("classifierWindow", () => {
  it("chhote sandesh ko jaise hai waise rakhta hai", () => {
    expect(classifierWindow("नमस्ते")).toBe("नमस्ते");
  });

  it("lambe sandesh ka shuru aur aakhri hissa rakhta hai", () => {
    const text = "A".repeat(3000) + "END";
    const out = classifierWindow(text);
    expect(out.length).toBeLessThan(2000);
    expect(out.startsWith("AAAA")).toBe(true);
    expect(out.endsWith("END")).toBe(true);
  });
});
