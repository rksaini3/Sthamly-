import { describe, expect, it } from "vitest";
import { fontFaceCss, htmlEscape, newsCardHtml, statusPosterHtml, toBase64 } from "./htmlCards";

describe("htmlEscape", () => {
  it("escapes markup in user text", () => {
    expect(htmlEscape(`<img src=x onerror="a">&'`)).toBe("&lt;img src=x onerror=&quot;a&quot;&gt;&amp;&#39;");
  });
});

describe("toBase64", () => {
  it("encodes bytes like btoa", () => {
    expect(toBase64(new Uint8Array([104, 105]))).toBe("aGk=");
  });
});

describe("card templates", () => {
  const fonts = fontFaceCss(new Uint8Array([1]), new Uint8Array([2]));

  it("embeds both font weights as data URIs", () => {
    expect(fonts).toContain("font-weight:400");
    expect(fonts).toContain("font-weight:700");
    expect(fonts).toContain("data:font/ttf;base64,");
  });

  it("news card escapes headline and source, keeps Hindi text", () => {
    const html = newsCardHtml({ headline: "कमल योजना <b>नई</b>", source: "A&B", date: "18 दिसंबर 2026", fonts });
    expect(html).toContain("कमल योजना &lt;b&gt;नई&lt;/b&gt;");
    expect(html).toContain("A&amp;B");
    expect(html).not.toContain("<b>नई</b>");
    expect(html).toContain('width:1080px;height:1080px');
  });

  it("status poster uses 1080x1920 and escapes message", () => {
    const html = statusPosterHtml({ title: "सुप्रभात", message: '"मेहनत" & लगन', fonts });
    expect(html).toContain("width:1080px;height:1920px");
    expect(html).toContain("&quot;मेहनत&quot; &amp; लगन");
  });
});
