// Bhaav sirf tab jab asli web source ho. Sources ke link aur title ki jaanch.
import { describe, expect, it } from "vitest";
import { extractSources } from "../src/providers/gemini-search";
import { buildPrompt, istToday, marketCacheKey } from "../src/routes/market";

describe("extractSources", () => {
  it("sirf https link, dobara wale hata kar", () => {
    const body = {
      candidates: [
        {
          groundingMetadata: {
            groundingChunks: [
              { web: { uri: "https://a.example.com/x", title: " Mandi A " } },
              { web: { uri: "https://a.example.com/x" } },
              { web: { uri: "javascript:alert(1)", title: "bad" } },
              { web: { uri: "https://b.example.com/y" } },
            ],
          },
        },
      ],
    };
    expect(extractSources(body)).toEqual([
      { title: "Mandi A", url: "https://a.example.com/x" },
      { title: "https://b.example.com/y", url: "https://b.example.com/y" },
    ]);
  });

  it("source na ho to khaali list", () => {
    expect(extractSources({ candidates: [{ content: { parts: [{ text: "x" }] } }] })).toEqual([]);
    expect(extractSources(null)).toEqual([]);
  });
});

describe("buildPrompt", () => {
  it("tareekh aur 'bhaav na mile' wali line hoti hai", () => {
    const p = buildPrompt("प्याज़", "2026-11-30");
    expect(p).toContain("2026-11-30");
    expect(p).toContain("भरोसेमंद ताज़ा भाव नहीं मिला");
  });

  it("istToday YYYY-MM-DD deta hai", () => {
    expect(istToday(Date.UTC(2026, 10, 29, 20, 0, 0))).toBe("2026-11-30");
  });
});

describe("market KV cache key", () => {
  it("chhote-bade aur extra space se ek hi key", () => {
    expect(marketCacheKey("  Sone  Ka Bhaav ", "2026-11-30")).toBe(marketCacheKey("sone ka bhaav", "2026-11-30"));
  });
  it("naye din par alag key, purana bhaav nahi chalega", () => {
    expect(marketCacheKey("सोना", "2026-11-30")).not.toBe(marketCacheKey("सोना", "2026-12-01"));
  });
});
