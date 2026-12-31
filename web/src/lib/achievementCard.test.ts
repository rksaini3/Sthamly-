import { describe, expect, it } from "vitest";
import { HEADLINE, cardableItems, fitTitle, parseCompletion, wrapWords } from "./achievementCard";

// Har akshar ki chaudai 10px maan kar test karte hain।
const measure = (s: string) => s.length * 10;

describe("parseCompletion", () => {
  it("success jawab se kism aur kaam ka naam nikalta hai", () => {
    const text = [
      "आपका काम तैयार है:",
      "✅ तस्वीर: Ek onions image bnao – चरण 1",
      "✅ स्लाइड्स: Business plan – चरण 2",
    ].join("\n");
    expect(parseCompletion(text)).toEqual([
      { kind: "image", title: "Ek onions image bnao – चरण 1" },
      { kind: "slides", title: "Business plan – चरण 2" },
    ]);
  });

  it("live jawab: header se pehle ki line ho to bhi card milta hai", () => {
    const text = "योजना बन गई। काम शुरू कर रहा हूँ…\n\nआपका काम तैयार है:\n✅ स्लाइड्स: Business plan";
    expect(parseCompletion(text)).toEqual([{ kind: "slides", title: "Business plan" }]);
  });

  it("nakami wala jawab (काम पूरा नहीं) par null", () => {
    const text = "काम पूरा नहीं हो सका। जितना बना, वो नीचे है:\n❌ तस्वीर: नहीं बन सका।";
    expect(parseCompletion(text)).toBeNull();
  });

  it("aam baat par null, card button nahi dikhega", () => {
    expect(parseCompletion("नमस्कार! आज मैं कैसे मदद करूँ?")).toBeNull();
  });

  it("ajnaat label ki line chhod deta hai", () => {
    const text = "आपका काम तैयार है:\n✅ अज्ञात: कुछ\n✅ दस्तावेज़: रिपोर्ट";
    expect(parseCompletion(text)).toEqual([{ kind: "document", title: "रिपोर्ट" }]);
  });
});

describe("wrapWords", () => {
  it("chaudai ke hisaab se lines todta hai", () => {
    const res = wrapWords("एक दो तीन चार", 70, measure, 4);
    expect(res.lines).toEqual(["एक दो", "तीन चार"]);
    expect(res.overflow).toBe(false);
  });

  it("maxLines se zyada ho to overflow true", () => {
    const res = wrapWords("a bb ccc dddd eeeee", 30, measure, 2);
    expect(res.overflow).toBe(true);
    expect(res.lines.length).toBe(2);
  });
});

describe("fitTitle", () => {
  it("chhote size par fit ho jaata hai aur ellipsis nahi lagta", () => {
    let size = 0;
    const res = fitTitle("छोटा नाम", 900, 640, 4, (px) => (size = px), (s) => s.length * (size / 2));
    expect(res.lines.join(" ")).toBe("छोटा नाम");
    expect(res.lines.join("")).not.toContain("…");
  });

  it("bahut lamba naam kaat kar ellipsis lagata hai", () => {
    let size = 0;
    const long = Array.from({ length: 60 }, (_, i) => `शब्द${i}`).join(" ");
    const res = fitTitle(long, 300, 200, 2, (px) => (size = px), (s) => s.length * (size / 2));
    expect(res.lines[res.lines.length - 1]!.endsWith("…")).toBe(true);
    expect(res.lines.length).toBeLessThanOrEqual(2);
  });
});

describe("HEADLINE", () => {
  it("har kism ki hindi aur english headline hai", () => {
    for (const k of ["image", "slides", "website", "document", "card"] as const) {
      expect(HEADLINE[k].hi.length).toBeGreaterThan(0);
      expect(HEADLINE[k].en.length).toBeGreaterThan(0);
    }
  });
});

describe("cardableItems", () => {
  it("presentation (slides) card se bahar rehta hai", () => {
    expect(
      cardableItems([
        { kind: "slides", title: "Deck" },
        { kind: "image", title: "Pic" },
      ]),
    ).toEqual([{ kind: "image", title: "Pic" }]);
  });
  it("sirf presentation ho to khali list", () => {
    expect(cardableItems([{ kind: "slides", title: "Deck" }])).toEqual([]);
  });
});
