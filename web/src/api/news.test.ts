import { afterEach, describe, expect, it, vi } from "vitest";
import { fetchNews } from "./news";

afterEach(() => vi.unstubAllGlobals());

describe("fetchNews", () => {
  it("app ki bhasha (lang) worker ko bhejta hai", async () => {
    const urls: string[] = [];
    vi.stubGlobal("fetch", async (u: string) => {
      urls.push(u);
      return new Response(JSON.stringify({ items: [{ title: "Rain", link: "https://n/1", source: "The Hindu", published_at: null }] }), { status: 200 });
    });
    const en = await fetchNews("general", "en");
    await fetchNews("farmer", "hi");
    expect(en.status).toBe("ok");
    expect(urls[0]).toMatch(/topic=general&lang=en$/);
    expect(urls[1]).toMatch(/topic=farmer&lang=hi$/);
  });
});
