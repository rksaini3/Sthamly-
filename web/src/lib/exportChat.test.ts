import { describe, expect, it } from "vitest";
import { chatToPrintHtml, chatToText, escapeHtml, exportFileBase } from "./exportChat";

describe("escapeHtml", () => {
  it("HTML ke khatarnak characters escape karta hai", () => {
    expect(escapeHtml(`<script>"x" & 'y'</script>`)).toBe(
      "&lt;script&gt;&quot;x&quot; &amp; &#39;y&#39;&lt;/script&gt;",
    );
  });
});

describe("exportFileBase", () => {
  it("unsafe characters hata deta hai", () => {
    expect(exportFileBase("गेहूं/चावल: <bad>?")).toBe("गेहूं चावल bad");
  });
  it("khaali title par fallback", () => {
    expect(exportFileBase("   ")).toBe("sthamly-chat");
    expect(exportFileBase("!!!")).toBe("sthamly-chat");
  });
  it("lambai 40 tak", () => {
    expect(Array.from(exportFileBase("क".repeat(80)))).toHaveLength(40);
  });
});

describe("chatToText", () => {
  it("title, labels aur khaali sandesh skip", () => {
    const out = chatToText("मेरी चैट", [
      { role: "user", content: "नमस्ते" },
      { role: "assistant", content: "  नमस्ते, कैसे हैं?  " },
      { role: "assistant", content: "   " },
    ]);
    expect(out).toContain("मेरी चैट");
    expect(out).toContain("आप:\nनमस्ते");
    expect(out).toContain("Sthamly:\nनमस्ते, कैसे हैं?");
    expect(out.split("Sthamly:")).toHaveLength(2);
  });
  it("tasveer par [तस्वीर] ka nishan", () => {
    const out = chatToText("x", [{ role: "assistant", content: "", image: "u" }]);
    expect(out).toContain("[तस्वीर]");
  });
});

describe("chatToPrintHtml", () => {
  it("content ko escape karta hai, script nahi aata", () => {
    const html = chatToPrintHtml("T", [{ role: "user", content: "<img src=x onerror=alert(1)>" }]);
    expect(html).not.toContain("<img src=x");
    expect(html).toContain("&lt;img src=x onerror=alert(1)&gt;");
  });
});

describe("chatToPrintHtml markdown", () => {
  it("assistant ka ** bold aur table HTML bante hain, kachcha markdown nahi", () => {
    const html = chatToPrintHtml("T", [
      { role: "assistant", content: "**डेटा फ्युडिशरी**\n\n| पहलू | विवरण |\n| --- | --- |\n| सहमति | <b>हाँ</b> |" },
    ]);
    expect(html).toContain("<strong>डेटा फ्युडिशरी</strong>");
    expect(html).toContain("<table>");
    expect(html).toContain("<th>पहलू</th>");
    expect(html).not.toContain("**");
    expect(html).not.toContain("| पहलू |");
    expect(html).toContain("&lt;b&gt;हाँ&lt;/b&gt;");
  });
});
