import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { PAGES, PAGES_EN, PAGE_PAIRS, alternatesFor, pageForPath } from "./seo";
import { TOOL_PAGES } from "./toolPages";
import { TOOL_PAGES_EN } from "./toolPagesEn";
import { TOOL_META, TOOL_META_EN, TOOL_PAIRS } from "./toolMeta";

describe("pageForPath", () => {
  it("public pages index hote hain", () => {
    expect(pageForPath("/chat")).toBe(PAGES.chat);
    expect(pageForPath("/create")).toBe(PAGES.create);
    expect(pageForPath("/plans")).toBe(PAGES.plans);
    expect(pageForPath("/chat")).toMatchObject({ indexable: true, path: "/chat" });
  });

  it("trailing slash se fark nahi padta", () => {
    expect(pageForPath("/plans/")).toBe(PAGES.plans);
  });

  it("chat ki conversation user-specific hai, noindex", () => {
    expect(pageForPath("/chat/abc-123")).toMatchObject({ indexable: false });
  });

  it("login search mein nahi, canonical /login par hai; private pages noindex hain", () => {
    expect(pageForPath("/login").indexable).toBe(false);
    expect(pageForPath("/login").keepCanonical).toBe(true);
    for (const p of ["/usage", "/settings", "/gallery", "/notebook", "/qr"]) {
      expect(pageForPath(p).indexable).toBe(false);
    }
  });

  it("anjaan path 404 page hai, noindex", () => {
    expect(pageForPath("/kuch-nahi")).toBe(PAGES.notFound);
    expect(pageForPath("/kuch-nahi").indexable).toBe(false);
  });

  it("har indexable page ka title aur description khaali nahi", () => {
    for (const page of Object.values(PAGES)) {
      if (!page.indexable) continue;
      expect(page.title.trim().length).toBeGreaterThan(0);
      expect(page.title.length).toBeLessThanOrEqual(70);
      expect(page.description.length).toBeGreaterThanOrEqual(50);
      expect(page.description.length).toBeLessThanOrEqual(160);
    }
  });

  it("tool pages search ke liye index hote hain, aur meta sahi hai", () => {
    for (const tool of TOOL_PAGES) {
      const def = pageForPath(tool.path);
      expect(def.indexable).toBe(true);
      expect(def.path).toBe(tool.path);
      expect(def.title.length).toBeLessThanOrEqual(70);
      expect(def.description.length).toBeGreaterThanOrEqual(50);
      expect(def.description.length).toBeLessThanOrEqual(160);
      expect(tool.faqs.length).toBeGreaterThanOrEqual(2);
      expect(tool.steps.length).toBe(3);
      const words = [tool.intro, ...tool.steps, ...(tool.article ?? []).flatMap((s) => [s.h, ...s.p])].join(" ").split(/\s+/).length;
      if (tool.article) expect(words).toBeGreaterThanOrEqual(300);
    }
  });

  it("anjaan tool path 404 hai", () => {
    expect(pageForPath("/tools/kuch-nahi").indexable).toBe(false);
    expect(pageForPath("/product-title-generator-x").indexable).toBe(false);
  });
});

describe("toolMeta sync", () => {
  it("TOOL_META, toolPages ke path, title aur description se milta hai", () => {
    expect(TOOL_META.map((t) => ({ path: t.path, title: t.title, description: t.description }))).toEqual(
      TOOL_PAGES.map((t) => ({ path: t.path, title: t.title, description: t.description })),
    );
  });

  it("TOOL_META_EN, toolPagesEn ke path, title aur description se milta hai", () => {
    expect(TOOL_META_EN.map((t) => ({ path: t.path, title: t.title, description: t.description }))).toEqual(
      TOOL_PAGES_EN.map((t) => ({ path: t.path, title: t.title, description: t.description })),
    );
  });
});

describe("English pages (/en)", () => {
  it("/en aur /en/faq English mein index hote hain", () => {
    expect(pageForPath("/en")).toMatchObject({ indexable: true, path: "/en", lang: "en" });
    expect(pageForPath("/en/faq")).toMatchObject({ indexable: true, path: "/en/faq", lang: "en" });
    expect(pageForPath("/en/")).toMatchObject({ path: "/en" });
  });

  it("English home aur FAQ ka meta sahi lambai mein hai", () => {
    for (const page of Object.values(PAGES_EN)) {
      expect(page.title.length).toBeLessThanOrEqual(70);
      expect(page.description.length).toBeGreaterThanOrEqual(50);
      expect(page.description.length).toBeLessThanOrEqual(160);
    }
  });

  it("English tool pages index hote hain, aur content ke rules Hindi jaise hain", () => {
    for (const tool of TOOL_PAGES_EN) {
      const def = pageForPath(tool.path);
      expect(def).toMatchObject({ indexable: true, path: tool.path, lang: "en" });
      expect(def.title.length).toBeLessThanOrEqual(70);
      expect(def.description.length).toBeGreaterThanOrEqual(50);
      expect(def.description.length).toBeLessThanOrEqual(160);
      expect(tool.faqs.length).toBeGreaterThanOrEqual(2);
      expect(tool.steps.length).toBe(3);
      const words = [tool.intro, ...tool.steps, ...(tool.article ?? []).flatMap((s) => [s.h, ...s.p])].join(" ").split(/\s+/).length;
      if (tool.article) expect(words).toBeGreaterThanOrEqual(300);
    }
  });

  it("anjaan English path noindex hai", () => {
    expect(pageForPath("/en/tools/kuch-nahi").indexable).toBe(false);
    expect(pageForPath("/en/kuch").indexable).toBe(false);
  });
});

describe("hreflang pairs", () => {
  it("har Hindi-English jode mein dono paths maujood hain", () => {
    expect(TOOL_PAIRS.length).toBe(TOOL_PAGES.length);
    expect(TOOL_PAIRS.length).toBe(TOOL_PAGES_EN.length);
    const hiPaths = new Set([...TOOL_PAGES.map((t) => t.path), "/", "/faq"]);
    const enPaths = new Set([...TOOL_PAGES_EN.map((t) => t.path), "/en", "/en/faq"]);
    for (const pair of PAGE_PAIRS) {
      expect(hiPaths.has(pair.hi)).toBe(true);
      expect(enPaths.has(pair.en)).toBe(true);
    }
  });

  it("alternatesFor hi, en aur x-default deta hai, dono paths se", () => {
    const fromHi = alternatesFor("/faq");
    const fromEn = alternatesFor("/en/faq");
    expect(fromHi).toEqual(fromEn);
    expect(fromHi?.map((a) => a.hreflang)).toEqual(["hi", "en", "x-default"]);
    expect(alternatesFor("/kuch-nahi")).toBeNull();
  });

  it("sitemap mein har hreflang wala URL maujood hai", () => {
    const xml = readFileSync(new URL("../../public/sitemap.xml", import.meta.url), "utf8");
    const urls = PAGE_PAIRS.flatMap((p) => [p.hi, p.en]).map((p) => `https://www.sthamly.com${p}`);
    for (const url of urls) {
      expect(xml).toContain(`<loc>${url}</loc>`);
    }
  });
});

describe("marketing pages", () => {
  const paths = [
    "/en/create-ai-agent",
    "/en/explore-ai-agents",
    "/en/how-it-works",
    "/en/ai-agents-for-business",
    "/en/pricing",
    "/en/about",
  ];
  it("har page ka apna meta hai, indexable, sitemap aur llms.txt mein", () => {
    const sitemap = readFileSync(new URL("../../public/sitemap.xml", import.meta.url), "utf8");
    const llms = readFileSync(new URL("../../public/llms.txt", import.meta.url), "utf8");
    for (const path of paths) {
      const page = pageForPath(path);
      expect(page.path).toBe(path);
      expect(page.indexable).toBe(true);
      expect(page.lang).toBe("en");
      expect(sitemap).toContain(`<loc>https://www.sthamly.com${path}</loc>`);
      expect(llms).toContain(`https://www.sthamly.com${path}`);
    }
    expect(new Set(paths.map((p) => pageForPath(p).title)).size).toBe(paths.length);
  });
});
