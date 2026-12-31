import { describe, expect, it } from "vitest";
import { answerLayout, stripMarkdown } from "./answerCard";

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
