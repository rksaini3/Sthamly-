// Chat search ke helpers: query ki safai aur snippet (DB ke bina).
import { describe, expect, it } from "vitest";
import { makeSnippet, parseSearchTerm } from "../src/routes/history";

const url = (q: string | null) =>
  new URL(`https://api.test/api/chat/history${q === null ? "" : `?q=${encodeURIComponent(q)}`}`);

describe("parseSearchTerm", () => {
  it("spaces ek karta hai aur trim karta hai", () => {
    expect(parseSearchTerm(url("  दाल   चावल  "))).toBe("दाल चावल");
  });

  it("control characters hata deta hai", () => {
    expect(parseSearchTerm(url("दाल\u0007चावल"))).toBe("दाल चावल");
  });

  it("2 se kam characters par invalid", () => {
    expect(() => parseSearchTerm(url("a"))).toThrow();
    expect(() => parseSearchTerm(url("   "))).toThrow();
    expect(() => parseSearchTerm(url(null))).toThrow();
  });

  it("100 se zyada characters par invalid", () => {
    expect(() => parseSearchTerm(url("क".repeat(101)))).toThrow();
    expect(parseSearchTerm(url("क".repeat(100)))).toHaveLength(100);
  });
});

describe("makeSnippet", () => {
  it("shabd ke aas-paas ka tukda deta hai, dono taraf … ke saath", () => {
    const text = "x".repeat(200) + " गेहूं की बुवाई " + "y".repeat(200);
    const snip = makeSnippet(text, "गेहूं");
    expect(snip).toContain("गेहूं");
    expect(snip.startsWith("…")).toBe(true);
    expect(snip.endsWith("…")).toBe(true);
    expect(snip.length).toBeLessThan(200);
  });

  it("chhota content poora dikhata hai bina …", () => {
    expect(makeSnippet("Hello World", "world")).toBe("Hello World");
  });

  it("case ko ignore karta hai", () => {
    expect(makeSnippet("Make a PLAN today", "plan")).toContain("PLAN");
  });
});
