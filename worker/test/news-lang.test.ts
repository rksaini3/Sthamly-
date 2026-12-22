import { afterEach, describe, expect, it, vi } from "vitest";
import { handleNews } from "../src/routes/news";
import type { Env } from "../src/env";

const RSS_HI = `<rss><channel><item><title>मंडी में आलू का भाव बढ़ा</title><link>https://hi.example/1</link></item></channel></rss>`;
const RSS_EN = `<rss><channel>
<item><title>Monsoon rains lift crop sowing across India</title><link>https://en.example/1</link></item>
<item><title>Police arrest three in theft case</title><link>https://en.example/2</link></item>
</channel></rss>`;

function fakeEnv(store: Map<string, string>): Env {
  const STATE = {
    get: async (k: string, type?: string) => {
      const v = store.get(k);
      if (v === undefined) return null;
      return type === "json" ? JSON.parse(v) : v;
    },
    put: async (k: string, v: string) => void store.set(k, v),
  };
  return { STATE } as unknown as Env;
}

afterEach(() => vi.unstubAllGlobals());

describe("news lang", () => {
  it("lang=en: English feeds se English khabar, aur apradh wali nahi", async () => {
    const urls: string[] = [];
    vi.stubGlobal("fetch", async (u: string) => {
      urls.push(u);
      return new Response(RSS_EN, { status: 200 });
    });
    const store = new Map<string, string>();
    const res = await handleNews(new Request("https://x.test/api/news?topic=general&lang=en"), fakeEnv(store));
    const body = (await res.json()) as { lang: string; items: { title: string }[] };
    expect(body.lang).toBe("en");
    expect(body.items.map((i) => i.title)).toEqual(["Monsoon rains lift crop sowing across India"]);
    expect(urls.every((u) => /thehindu\.com|indianexpress\.com/.test(u))).toBe(true);
    expect([...store.keys()]).toEqual(["news:v10:en:general"]);
  });

  it("lang na ho to Hindi feeds, purani cache key", async () => {
    const urls: string[] = [];
    vi.stubGlobal("fetch", async (u: string) => {
      urls.push(u);
      return new Response(RSS_HI, { status: 200 });
    });
    const store = new Map<string, string>();
    const res = await handleNews(new Request("https://x.test/api/news?topic=general"), fakeEnv(store));
    const body = (await res.json()) as { lang: string; items: { title: string }[] };
    expect(body.lang).toBe("hi");
    expect(body.items[0]?.title).toBe("मंडी में आलू का भाव बढ़ा");
    expect(urls.some((u) => /thehindu\.com/.test(u))).toBe(false);
    expect([...store.keys()]).toEqual(["news:v10:general"]);
  });

  it("rashifal wali khabar kisi topic mein nahi aati", async () => {
    const rss = `<rss><channel>
<item><title>आज का राशिफल 21 दिसंबर 2026: इन चार राशि वालों का चमकेगा भाग्य, कोर्ट में फैसला</title><link>https://hi.example/h</link></item>
<item><title>सुप्रीम कोर्ट ने जमानत पर फैसला सुनाया</title><link>https://hi.example/l</link></item>
</channel></rss>`;
    vi.stubGlobal("fetch", async () => new Response(rss, { status: 200 }));
    const res = await handleNews(new Request("https://x.test/api/news?topic=legal"), fakeEnv(new Map()));
    const body = (await res.json()) as { items: { link: string }[] };
    expect(body.items.map((i) => i.link)).toEqual(["https://hi.example/l"]);
  });

  it("Hindi aur English ka cache alag", async () => {
    const store = new Map<string, string>([["news:v10:farmer", JSON.stringify({ items: [{ title: "हिंदी", link: "https://h", source: null, published_at: null }], fetched_at: "x", source: "s" })]]);
    vi.stubGlobal("fetch", async () => new Response(RSS_EN, { status: 200 }));
    const res = await handleNews(new Request("https://x.test/api/news?topic=farmer&lang=en"), fakeEnv(store));
    const body = (await res.json()) as { items: { title: string }[] };
    expect(body.items[0]?.title).toMatch(/Monsoon/);
  });
});
