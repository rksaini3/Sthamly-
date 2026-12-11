// @vitest-environment node
import { describe, expect, it } from "vitest";
import JSZip from "jszip";
import { deckToPptx, fontFor } from "./deckToPptx";

const PNG = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=";

describe("deckToPptx", () => {
  it("valid pptx zip banata hai: masters, slides aur Hindi text", async () => {
    const blob = await deckToPptx(
      {
        title: "बिक्री रिपोर्ट",
        slides: [
          { heading: "पहला स्लाइड", bullets: ["एक", "दो"], image_prompt: null },
          { heading: "Second", bullets: ["three"], image_prompt: null },
        ],
      },
      [null, PNG],
    );
    const zip = await JSZip.loadAsync(await blob.arrayBuffer());
    expect(zip.file("ppt/presentation.xml")).not.toBeNull();
    expect(Object.keys(zip.files).some((f) => f.startsWith("ppt/slideLayouts/"))).toBe(true);
    const slide2 = await zip.file("ppt/slides/slide2.xml")?.async("string");
    expect(slide2).toContain("पहला स्लाइड");
    expect(Object.keys(zip.files).some((f) => f.startsWith("ppt/media/"))).toBe(true);
  });

  it("Devanagari ke liye Nirmala UI, baaki ke liye Arial", () => {
    expect(fontFor("नमस्ते")).toBe("Nirmala UI");
    expect(fontFor("Hello")).toBe("Arial");
  });
});
