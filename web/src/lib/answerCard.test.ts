import { describe, expect, it } from "vitest";
import { LAYOUTS, PALETTES, VISUALS, answerLayout, buildCaption, checklistPoints, firstNumber, nextVariant, pickVariant, splitCard, stripMarkdown, topicOf, variantFromStyle } from "./answerCard";

// Har akshar 0.5 × size chaudha maan kar test karte hain।
const measure = (size: number, s: string) => s.length * size * 0.5;

describe("answerLayout", () => {
  it("chhota jawab bade font par fit ho jaata hai, ellipsis nahi", () => {
    const res = answerLayout("छोटा सा जवाब", measure);
    expect(res.size).toBe(54);
    expect(res.lines.join(" ")).toBe("छोटा सा जवाब");
  });

  it("bahut lamba jawab chhote font par aata hai aur aakhir mein … lagta hai", () => {
    const long = Array.from({ length: 900 }, (_, i) => `शब्द${i}`).join(" ");
    const res = answerLayout(long, measure);
    expect(res.size).toBeLessThan(54);
    expect(res.lines[res.lines.length - 1]!.endsWith("…")).toBe(true);
  });

  it("khali jawab par khali lines", () => {
    expect(answerLayout("   ", measure).lines).toEqual([]);
  });
});

describe("card variant", () => {
  it("rand ke hisab se sahi rang, layout aur visual chunta hai", () => {
    expect(pickVariant(() => 0)).toEqual({ palette: 0, layout: 0, visual: 0 });
    const last = pickVariant(() => 0.999);
    expect(last.palette).toBe(PALETTES.length - 1);
    expect(last.layout).toBe(LAYOUTS.length - 1);
    expect(last.visual).toBe(VISUALS.length - 1);
  });

  it("nextVariant hamesha pichhle se alag hota hai", () => {
    const cur = { palette: 2, layout: 1, visual: 0 };
    expect(nextVariant(cur, () => 0.5)).not.toEqual(cur);
    // rand hamesha ek hi value de, tab bhi naya look milta hai
    const zero = { palette: 0, layout: 0, visual: 0 };
    expect(nextVariant(zero, () => 0)).not.toEqual(zero);
  });

  it("jawab ki pehli line title hai, baaki chhota nishkarsh", () => {
    const { title, body } = splitCard("## मुख्य बात\nयह एक छोटा निष्कर्ष है।\nऔर दूसरी बात।");
    expect(title).toBe("मुख्य बात");
    expect(body).toBe("यह एक छोटा निष्कर्ष है। और दूसरी बात।");
  });

  it("bahut lamba nishkarsh kaat diya jaata hai", () => {
    const long = "शब्द ".repeat(400);
    const { body } = splitCard(`शीर्षक\n${long}`);
    expect(Array.from(body).length).toBeLessThanOrEqual(321);
    expect(body.endsWith("…")).toBe(true);
  });

  it("chaudai kam ho to font chhota hota hai", () => {
    const long = Array.from({ length: 200 }, (_, i) => `शब्द${i}`).join(" ");
    const wide = answerLayout(long, measure, 900, 1180);
    const narrow = answerLayout(long, measure, 300, 1180);
    expect(narrow.size).toBeLessThanOrEqual(wide.size);
  });
});

describe("stripMarkdown table", () => {
  it("table ki separator line hat jaati hai aur row mein | nahi dikhta", () => {
    const src = "| संभाव्य प्रभाव | लोग |\n|---|---|\n| व्यवसाय | दुकानदार |";
    const out = stripMarkdown(src);
    expect(out).not.toContain("|");
    expect(out).not.toContain("---");
    expect(out).toContain("संभाव्य प्रभाव · लोग");
    expect(out).toContain("व्यवसाय · दुकानदार");
  });
});

describe("stripMarkdown", () => {
  it("markdown nishan hata deta hai", () => {
    expect(stripMarkdown("## शीर्षक\n**बोल्ड** और `कोड`\n- पहला\n[लिंक](https://x.y)")).toBe(
      "शीर्षक\nबोल्ड और कोड\n• पहला\nलिंक (https://x.y)",
    );
  });
});

describe("topic aur caption", () => {
  it("shabdon se vishay chunta hai", () => {
    expect(topicOf("बॉक्स ऑफिस पर फिल्म की कमाई")).toBe("film");
    expect(topicOf("क्रिकेट मैच में टीम जीती")).toBe("sport");
    expect(topicOf("कोई बात नहीं")).toBe("general");
  });

  it("caption mein title, nishkarsh aur link hota hai", () => {
    const cap = buildCaption("शीर्षक\nयह निष्कर्ष है।", "sthamly.com/?ref=ABC");
    expect(cap).toContain("शीर्षक");
    expect(cap).toContain("यह निष्कर्ष है।");
    expect(cap).toContain("sthamly.com/?ref=ABC");
  });
});

describe("templates aur AI suzav", () => {
  it("8 templates hain, aur AI ka naam sahi index mein jaata hai", () => {
    expect(LAYOUTS.length).toBe(8);
    const v = variantFromStyle({ template: "stat", palette: "noir" }, { palette: 0, layout: 0, visual: 2 });
    expect(LAYOUTS[v.layout]).toBe("stat");
    expect(PALETTES[v.palette]!.name).toBe("noir");
    expect(v.visual).toBe(2);
  });

  it("galat naam par purana variant rahta hai", () => {
    const base = { palette: 1, layout: 2, visual: 0 };
    expect(variantFromStyle({ template: "xyz", palette: "abc" }, base)).toEqual(base);
  });

  it("pehla number nikalta hai, nahi mile to null", () => {
    expect(firstNumber("कमाई ₹160.77 करोड़ रही")).toContain("160.77");
    expect(firstNumber("कोई संख्या नहीं")).toBeNull();
  });

  it("checklist ke bindu banta hai", () => {
    const pts = checklistPoints("पहला मुख्य बिंदु यहाँ है। दूसरा बिंदु भी यहाँ है।");
    expect(pts.length).toBeGreaterThanOrEqual(2);
  });
});

describe("clip shabd par", () => {
  it("title beech shabd mein nahi kat'ta", () => {
    const long = "शब्द ".repeat(30) + "आखिरी";
    const { title } = splitCard(long);
    expect(title.endsWith("…")).toBe(true);
    expect(title.slice(0, -1).endsWith(" ")).toBe(false);
    expect(title).not.toMatch(/ श$/);
  });
});
