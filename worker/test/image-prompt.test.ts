// Sthamly AI Worker: prompt sudhaarne (tidy) ke tests.
import { describe, expect, it } from "vitest";
import { tidyEnhancedPrompt } from "../src/providers/image-prompt";

describe("tidyEnhancedPrompt", () => {
  it("quotes aur 'Prompt:' label hata deta hai", () => {
    expect(tidyEnhancedPrompt('Prompt: "A red onion on a plain background"')).toBe(
      "A red onion on a plain background",
    );
  });

  it("khaali jawab par null deta hai", () => {
    expect(tidyEnhancedPrompt("   ")).toBeNull();
  });

  it("bahut lamba jawab par null deta hai", () => {
    expect(tidyEnhancedPrompt("a".repeat(1001))).toBeNull();
  });
});
