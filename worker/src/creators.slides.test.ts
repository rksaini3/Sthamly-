import { describe, expect, it } from "vitest";
import { buildSlidesHtml, deckJsonForHtml } from "./creators";

const deck = {
  title: "बिक्री </script> रिपोर्ट",
  slides: [{ heading: "पहला", bullets: ["एक"], image_prompt: null }],
};

describe("buildSlidesHtml deck JSON", () => {
  it("deck JSON HTML mein embed hota hai, aur </script> escape hota hai", () => {
    const html = buildSlidesHtml(deck, [null]);
    const m = /<script type="application\/json" id="sthamly-deck">([\s\S]*?)<\/script>/.exec(html);
    expect(m).not.toBeNull();
    expect(m?.[1]).not.toContain("</script");
    const parsed = JSON.parse(m?.[1] ?? "{}");
    expect(parsed.slides[0].heading).toBe("पहला");
  });
  it("deckJsonForHtml '<' ko escape karta hai", () => {
    expect(deckJsonForHtml(deck)).not.toContain("<");
  });
});
