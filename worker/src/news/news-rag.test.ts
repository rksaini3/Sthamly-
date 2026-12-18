import { describe, expect, it } from "vitest";
import type { Env } from "../env";
import { embedTexts, EMBED_DIM, normalizeTitle, pickNew, sha256Hex } from "./ingest";
import { withNewsContext, type NewsHit } from "./retrieve";

const item = (title: string, link: string) => ({ title, link, source: "Test", published_at: null });

describe("news ingest: dedupe", () => {
  it("skips URLs already in DB and repeats within the same batch", async () => {
    const items = [item("A", "https://x.test/a"), item("B", "https://x.test/b"), item("A again", "https://x.test/a")];
    const urlH = await Promise.all(items.map((i) => sha256Hex(i.link)));
    const titleH = await Promise.all(items.map((i) => sha256Hex(normalizeTitle(i.title))));
    const picked = pickNew(items, urlH, titleH, new Set([urlH[1]!]), new Set());
    expect(picked.map((p) => p.item.title)).toEqual(["A"]);
  });

  it("skips the same headline from another site (different URL)", async () => {
    const items = [item("कमल योजना: नई तारीख़!", "https://a.test/1"), item("कमल योजना  नई तारीख़", "https://b.test/9")];
    const urlH = await Promise.all(items.map((i) => sha256Hex(i.link)));
    const titleH = await Promise.all(items.map((i) => sha256Hex(normalizeTitle(i.title))));
    expect(titleH[0]).toBe(titleH[1]);
    expect(pickNew(items, urlH, titleH, new Set(), new Set())).toHaveLength(1);
  });

  it("skips headlines already stored", async () => {
    const items = [item("Old news", "https://x.test/new")];
    const urlH = [await sha256Hex(items[0]!.link)];
    const titleH = [await sha256Hex(normalizeTitle("Old news"))];
    expect(pickNew(items, urlH, titleH, new Set(), new Set(titleH))).toHaveLength(0);
  });

  it("sha256 is stable and 64 hex chars", async () => {
    const h = await sha256Hex("https://x.test/a");
    expect(h).toMatch(/^[0-9a-f]{64}$/);
    expect(await sha256Hex("https://x.test/a")).toBe(h);
  });
});

describe("news ingest: embeddings fail safe", () => {
  it("returns null without the AI binding instead of throwing", async () => {
    const env = {} as Env;
    expect(await embedTexts(env, ["कमल योजना"])).toBeNull();
  });

  it("rejects a wrong vector size", async () => {
    const env = { AI: { run: async () => ({ data: [[0.1, 0.2]] }) } } as unknown as Env;
    expect(await embedTexts(env, ["x"])).toBeNull();
    expect(EMBED_DIM).toBe(1024);
  });
});

describe("news retrieval: context note", () => {
  const hits: NewsHit[] = [
    { title: "कमल योजना की नई तारीख़", url: "https://news.test/1", source: "Test News", published_at: "2026-12-15T06:00:00Z" },
  ];

  it("adds the note before the last user message, with source and date", () => {
    const messages = [
      { role: "system" as const, content: "sys" },
      { role: "user" as const, content: "कमल योजना बताओ" },
    ];
    const out = withNewsContext(messages, hits, "18 December 2026");
    expect(out).toHaveLength(3);
    expect(out[1]?.role).toBe("system");
    expect(out[1]?.content).toContain("Test News, 2026-12-15");
    expect(out[2]).toEqual(messages[1]);
  });

  it("leaves messages unchanged when there are no hits", () => {
    const messages = [{ role: "user" as const, content: "hi" }];
    expect(withNewsContext(messages, [], "18 December 2026")).toEqual(messages);
  });
});
