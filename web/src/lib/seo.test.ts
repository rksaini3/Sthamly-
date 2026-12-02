import { describe, expect, it } from "vitest";
import { PAGES, pageForPath } from "./seo";
import { TOOL_PAGES } from "./toolPages";
import { TOOL_META } from "./toolMeta";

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

  it("login aur private pages noindex hain", () => {
    expect(pageForPath("/login").indexable).toBe(false);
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
    expect(pageForPath("/meesho-title-generator-x").indexable).toBe(false);
  });
});

describe("toolMeta sync", () => {
  it("TOOL_META, toolPages ke path, title aur description se milta hai", () => {
    expect(TOOL_META.map((t) => ({ path: t.path, title: t.title, description: t.description }))).toEqual(
      TOOL_PAGES.map((t) => ({ path: t.path, title: t.title, description: t.description })),
    );
  });
});
