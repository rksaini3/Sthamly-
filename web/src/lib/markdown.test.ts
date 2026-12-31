// Sthamly AI web: markdown parser ke tests.
import { describe, expect, it } from "vitest";
import { parseInline, parseMarkdown, safeHref, slideViewId } from "./markdown";

describe("parseInline", () => {
  it("**bold** ko bold banata hai, tare text mein nahi bachte", () => {
    const out = parseInline("**Subah jaldi utho:** Ek fixed time par");
    expect(out[0]).toEqual({ t: "b", c: [{ t: "text", v: "Subah jaldi utho:" }] });
    expect(out[1]).toEqual({ t: "text", v: " Ek fixed time par" });
  });

  it("adhoora ** (stream ke beech) bina ** ke text rehta hai", () => {
    expect(parseInline("**adhoora")).toEqual([{ t: "text", v: "adhoora" }]);
  });

  it("galat jodi wala ** (model ki adhoori bold line) text mein nahi dikhta", () => {
    const out = parseInline("**भारत में तहत **डेटा फ्युडिशरी (Data Fiduciary)** के रूप में।**");
    const text = out.map((n) => ("v" in n ? n.v : "")).join("") + out.map((n) => ("c" in n ? JSON.stringify(n.c) : "")).join("");
    expect(text).not.toContain("**");
  });

  it("*italic* aur `code` sambhalta hai", () => {
    expect(parseInline("ye *khaas* hai")[1]).toEqual({ t: "i", c: [{ t: "text", v: "khaas" }] });
    expect(parseInline("`npm i`")[0]).toEqual({ t: "code", v: "npm i" });
  });

  it("https link banata hai, javascript: nahi", () => {
    const ok = parseInline("[IRCTC](https://www.irctc.co.in)");
    expect(ok[0]).toMatchObject({ t: "a", href: "https://www.irctc.co.in/" });
    const bad = parseInline("[x](javascript:alert(1))");
    expect(bad.some((n) => n.t === "a")).toBe(false);
  });

  it("seedha url ke aakhir ka bindu link mein nahi aata", () => {
    const out = parseInline("dekho https://example.com/a.");
    expect(out[1]).toMatchObject({ t: "a", href: "https://example.com/a" });
    expect(out[2]).toEqual({ t: "text", v: "." });
  });
});

describe("parseMarkdown", () => {
  it("numbered list ko ol banata hai", () => {
    const blocks = parseMarkdown("1. **Ek:** pehla\n2. **Do:** doosra");
    expect(blocks).toHaveLength(1);
    expect(blocks[0]).toMatchObject({ t: "ol" });
    expect((blocks[0] as { items: unknown[] }).items).toHaveLength(2);
  });

  it("bullet list, heading aur paragraph alag blocks", () => {
    const blocks = parseMarkdown("## Sujhav\n\n- pehla\n- doosra\n\nAakhri line");
    expect(blocks.map((b) => b.t)).toEqual(["h", "ul", "p"]);
  });

  it("code fence ke andar markdown nahi chalta", () => {
    const blocks = parseMarkdown("```\n**raw**\n```");
    expect(blocks).toEqual([{ t: "code", v: "**raw**" }]);
  });

  it("band na hua code fence bhi toota nahi", () => {
    expect(parseMarkdown("```\nline")).toEqual([{ t: "code", v: "line" }]);
  });

  it("khaali text par koi block nahi", () => {
    expect(parseMarkdown("  \n\n")).toEqual([]);
  });
});

describe("safeHref", () => {
  it("sirf http aur https", () => {
    expect(safeHref("https://a.b")).toBe("https://a.b/");
    expect(safeHref("javascript:alert(1)")).toBeNull();
    expect(safeHref("data:text/html,x")).toBeNull();
    expect(safeHref("not a url")).toBeNull();
  });
});
describe("table", () => {
  it("| wali lines aur separator se table banta hai", () => {
    const blocks = parseMarkdown("| शुद्धता | 1 ग्राम |\n|---|---:|\n| 24 कैरेट | ₹12,801 |\n| 22 कैरेट | ₹11,735 |");
    expect(blocks).toHaveLength(1);
    const t = blocks[0];
    expect(t?.t).toBe("table");
    if (t?.t !== "table") return;
    expect(t.head).toHaveLength(2);
    expect(t.rows).toHaveLength(2);
    expect(t.rows[1]?.[1]).toEqual([{ t: "text", v: "₹11,735" }]);
  });

  it("table ke baad ka paragraph alag rehta hai", () => {
    const blocks = parseMarkdown("| a | b |\n|---|---|\n| 1 | 2 |\n\nध्यान दें");
    expect(blocks.map((b) => b.t)).toEqual(["table", "p"]);
  });

  it("akela | wali line table nahi banati", () => {
    const blocks = parseMarkdown("दाम | ₹100 सही है");
    expect(blocks[0]?.t).toBe("p");
  });
});

describe("tasveer (image line)", () => {
  it("poori line ![alt](https) tasveer block banti hai", () => {
    const out = parseMarkdown("![प्याज़ की तस्वीर](https://example.com/a.png)");
    expect(out).toEqual([{ t: "img", src: "https://example.com/a.png", alt: "प्याज़ की तस्वीर" }]);
  });

  it("javascript: wali tasveer nahi banti", () => {
    expect(parseMarkdown("![x](javascript:alert(1))")).not.toContainEqual(expect.objectContaining({ t: "img" }));
  });
});

describe("code block ki bhasha", () => {
  it("fence ke saath bhasha ka naam rakhta hai", () => {
    expect(parseMarkdown("```ts\nconst a = 1\n```")).toEqual([{ t: "code", v: "const a = 1", lang: "ts" }]);
  });

  it("bina bhasha ke fence par lang nahi jodta", () => {
    const [block] = parseMarkdown("```\nline\n```");
    expect(block).toEqual({ t: "code", v: "line" });
    expect(block && "lang" in block).toBe(false);
  });
});

describe("math formulas", () => {
  it("inline $...$ formula", () => {
    expect(parseInline("x का वर्ग $x^2$ है")).toEqual([
      { t: "text", v: "x का वर्ग " },
      { t: "math", v: "x^2", display: false },
      { t: "text", v: " है" },
    ]);
  });
  it("display $$...$$ formula", () => {
    expect(parseInline("$$a+b$$")).toEqual([{ t: "math", v: "a+b", display: true }]);
  });
  it("keemat formula nahi banti", () => {
    const nodes = parseInline("₹5 से $10 और $20 तक");
    expect(nodes.some((n) => n.t === "math")).toBe(false);
  });
  it("shabd ke beech $ formula nahi", () => {
    expect(parseInline("a$b$c").some((n) => n.t === "math")).toBe(false);
  });
});

describe("#### jaisi heading", () => {
  it("#### ek heading ban jaata hai, literal # nahi", () => {
    const blocks = parseMarkdown("#### दिन-वार योजना (Day-wise Plan):");
    const first = blocks[0];
    expect(first?.t).toBe("h");
    expect(first && first.t === "h" ? first.level : 0).toBe(3);
  });
});

describe("slide link", () => {
  const id = "218eb31b-199e-4224-8b3c-3d56869189d7";
  it("/api/slide/<id> clickable link banta hai", () => {
    expect(parseInline(`[Deck](/api/slide/${id})`)).toEqual([
      { t: "a", href: `/api/slide/${id}`, c: [{ t: "text", v: "Deck" }] },
    ]);
    expect(slideViewId(`/api/slide/${id}`)).toBe(id);
  });
  it("galat id par raw text hi rehta hai", () => {
    expect(slideViewId("/api/slide/abc")).toBeNull();
  });
});
