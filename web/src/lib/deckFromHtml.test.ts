// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { parseDeckFromSlidesHtml } from "./deckFromHtml";

const PNG = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=";

const html = `<!doctype html><html><body>
<header class="cover"><h1>रिपोर्ट</h1></header>
<section class="slide"><h2>पहला</h2><ul><li>एक</li></ul></section>
<section class="slide"><h2>दूसरा</h2><figure><img src="${PNG}"></figure></section>
<script type="application/json" id="sthamly-deck">{"title":"रिपोर्ट","slides":[{"heading":"पहला","bullets":["एक"],"image_prompt":null},{"heading":"दूसरा","bullets":[],"image_prompt":null}]}</script>
</body></html>`;

describe("parseDeckFromSlidesHtml", () => {
  it("deck aur slide ki images nikalta hai", () => {
    const out = parseDeckFromSlidesHtml(html);
    expect(out?.deck.slides.length).toBe(2);
    expect(out?.images).toEqual([null, PNG]);
  });
  it("purane HTML (bina JSON) par null", () => {
    expect(parseDeckFromSlidesHtml("<html><body><section class=\"slide\"></section></body></html>")).toBeNull();
  });
});
