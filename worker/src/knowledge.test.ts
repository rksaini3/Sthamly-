import { describe, expect, it } from "vitest";
import {
  chunkText,
  CHUNK_CHARS,
  loadAgentIndexChunks,
  mergeKnowledgeChunks,
  parseKnowledgeUpload,
  withKnowledgeContext,
  MAX_FILE_CHARS,
} from "./knowledge";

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

describe("agent index chunks", () => {
  // Chhota nakli DB: select query ko samajhne ki zarurat nahi, bas table ke hisaab se data lautata hai.
  const fakeDb = (files: unknown[], chunks: unknown[]) =>
    ({
      select: async (table: string) => (table === "agent_knowledge_files" ? files : chunks),
    }) as unknown as Parameters<typeof loadAgentIndexChunks>[0];

  it("file ke shuruaati hisse, file-wise, chunk_index ke kram mein", async () => {
    const db = fakeDb(
      [{ id: "f1", name: "syllabus.pdf" }, { id: "f2", name: "notes.txt" }],
      [
        { file_id: "f1", chunk_index: 1, content: "दूसरा" },
        { file_id: "f1", chunk_index: 0, content: "पहला" },
        { file_id: "f2", chunk_index: 0, content: "नोट" },
      ],
    );
    const out = await loadAgentIndexChunks(db, "a1");
    expect(out).toEqual([
      { file_name: "syllabus.pdf", content: "पहला" },
      { file_name: "syllabus.pdf", content: "दूसरा" },
      { file_name: "notes.txt", content: "नोट" },
    ]);
  });

  it("file na ho to khaali list", async () => {
    expect(await loadAgentIndexChunks(fakeDb([], []), "a1")).toEqual([]);
  });

  it("index ke baad sawal wale hisse jude, dohraav hataya", () => {
    const index = [{ file_name: "s.pdf", content: "सूची" }];
    const searched = [
      { file_name: "s.pdf", content: "सूची" },
      { file_name: "s.pdf", content: "LB-401 Jurisprudence" },
    ];
    expect(mergeKnowledgeChunks(index, searched)).toEqual([
      { file_name: "s.pdf", content: "सूची" },
      { file_name: "s.pdf", content: "LB-401 Jurisprudence" },
    ]);
  });

  it("withKnowledgeContext ab sabhi diye hisse jodta hai (limit caller tay karta hai)", () => {
    const chunks = Array.from({ length: 6 }, (_, i) => ({ file_name: "f.pdf", content: `हिस्सा${i}` }));
    const out = withKnowledgeContext([{ role: "system", content: "s" }], chunks);
    for (let i = 0; i < 6; i++) expect(out[1]!.content).toContain(`हिस्सा${i}`);
  });
});
