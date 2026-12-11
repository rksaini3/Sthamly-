import { describe, expect, it } from "vitest";
import { collectChatArtifacts, splitHtmlFiles } from "./artifactFiles";

describe("splitHtmlFiles", () => {
  it("style aur inline script ko alag files mein le jaata hai", () => {
    const html = '<html><head><style>p{color:red}</style></head><body><p>hi</p><script>console.log(1)</script></body></html>';
    const f = splitHtmlFiles(html);
    expect(f["styles.css"]).toContain("p{color:red}");
    expect(f["script.js"]).toContain("console.log(1)");
    expect(f["index.html"]).toContain('href="styles.css"');
    expect(f["index.html"]).not.toContain("console.log");
  });

  it("JSON deck script ko nahi chhedta", () => {
    const html = '<html><body><script type="application/json" id="sthamly-deck">{"a":1}</script></body></html>';
    const f = splitHtmlFiles(html);
    expect(f["index.html"]).toContain('{"a":1}');
    expect(f["script.js"]).toBeUndefined();
  });
});

describe("collectChatArtifacts", () => {
  it("sirf assistant ke html blocks lete hain", () => {
    const items = collectChatArtifacts([
      { role: "user", content: "```html\n<p>x</p>\n```" },
      { role: "assistant", content: "ye lo\n```html\n<title>Ring</title><p>r</p>\n```" },
    ]);
    expect(items).toHaveLength(1);
    expect(items[0]?.title).toBe("Ring");
  });
});
