// @vitest-environment node
import { describe, expect, it } from "vitest";
import JSZip from "jszip";
import { deckToPptx } from "./deckToPptx";

describe("deckToPptx", () => {
  it("valid pptx zip banata hai, slides aur text ke saath", async () => {
    const blob = await deckToPptx(
      { title: "बिक्री रिपोर्ट", slides: [{ heading: "पहला स्लाइड", bullets: ["एक", "दो"], image_prompt: null }] },
      [null],
    );
    const zip = await JSZip.loadAsync(await blob.arrayBuffer());
    expect(zip.file("ppt/presentation.xml")).not.toBeNull();
    const slide1 = await zip.file("ppt/slides/slide2.xml")?.async("string");
    expect(slide1).toContain("पहला स्लाइड");
  });
});
