import { describe, expect, it } from "vitest";
import { chunkText, CHUNK_CHARS, parseKnowledgeUpload, withKnowledgeContext, MAX_FILE_CHARS } from "./knowledge";

describe("chunkText", () => {
  it("khaali text par kuch nahi", () => {
    expect(chunkText("   \n\n  ")).toEqual([]);
  });
  it("chhota text ek hi hissa", () => {
    expect(chunkText("नमस्ते दुनिया")).toEqual(["नमस्ते दुनिया"]);
  });
  it("lambe text ko size se chhote hisson mein todta hai", () => {
    const text = "शब्द ".repeat(1000);
    const parts = chunkText(text);
    expect(parts.length).toBeGreaterThan(1);
    for (const p of parts) expect(p.length).toBeLessThanOrEqual(CHUNK_CHARS);
  });
  it("hisson mein overlap hota hai taaki vakya beech se na kate", () => {
    const text = Array.from({ length: 300 }, (_, i) => `वाक्य${i} ।`).join(" ");
    const parts = chunkText(text, 200, 40);
    expect(parts[0]!.slice(-20)).toBeTruthy();
    const joined = parts.join(" ");
    expect(joined).toContain("वाक्य299");
    expect(parts.every((p) => p.length > 0)).toBe(true);
  });
  it("hamesha aage badhta hai, anant loop nahi", () => {
    expect(chunkText("abc".repeat(500), 10, 9).length).toBeGreaterThan(0);
  });
});

describe("parseKnowledgeUpload", () => {
  it("sahi upload lautaata hai", () => {
    expect(parseKnowledgeUpload({ name: " ब्रांड गाइड ", text: "कुछ" })).toEqual({ name: "ब्रांड गाइड", text: "कुछ" });
  });
  it("naam khaali ho to galat", () => {
    expect(() => parseKnowledgeUpload({ name: "  ", text: "कुछ" })).toThrow();
  });
  it("bahut bada text galat", () => {
    expect(() => parseKnowledgeUpload({ name: "a", text: "a".repeat(MAX_FILE_CHARS + 1) })).toThrow();
  });
  it("khaali text (scan PDF jaisa) galat", () => {
    expect(() => parseKnowledgeUpload({ name: "a", text: "   " })).toThrow();
  });
});

describe("withKnowledgeContext", () => {
  const base = [
    { role: "system", content: "sys" },
    { role: "user", content: "सवाल" },
  ];
  it("khaali chunks par messages nahi badalte", () => {
    expect(withKnowledgeContext(base, [])).toEqual(base);
  });
  it("system ke baad block jodta hai aur file ka naam dikhata hai", () => {
    const out = withKnowledgeContext(base, [{ file_name: "कीमतें.pdf", content: "₹99" }]);
    expect(out[1]!.role).toBe("system");
    expect(out[1]!.content).toContain("कीमतें.pdf");
    expect(out[1]!.content).toContain("₹99");
    expect(out.length).toBe(3);
  });
});
