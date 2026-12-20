import { describe, expect, it } from "vitest";
import { catalogMentions, getCatalog } from "../src/composio/catalog";

const CATALOG = [
  { slug: "shopify", name: "Shopify" },
  { slug: "zoom", name: "Zoom" },
  { slug: "google_analytics", name: "Google Analytics" },
  { slug: "gmail", name: "Gmail" },
  { slug: "box", name: "Box" },
];

describe("catalogMentions", () => {
  it("kisi bhi app ka naam pakadta hai", () => {
    expect(catalogMentions("Shopify me orders dikhao", CATALOG, new Set())).toEqual(["shopify"]);
    expect(catalogMentions("zoom meeting banao", CATALOG, new Set())).toEqual(["zoom"]);
    expect(catalogMentions("google analytics ka report bhejo", CATALOG, new Set())).toEqual(["google_analytics"]);
  });
  it("pehle se pehchane apps ko chhod deta hai", () => {
    expect(catalogMentions("gmail check karo", CATALOG, new Set(["gmail"]))).toEqual([]);
  });
  it("chhote naam (4 se kam) aur adhoore shabd nahi", () => {
    expect(catalogMentions("box me file rakho", CATALOG, new Set())).toEqual([]);
    expect(catalogMentions("zoomed photo dikhao", CATALOG, new Set())).toEqual([]);
  });
});

describe("getCatalog cache", () => {
  it("cache se padhta hai, API dobara nahi", async () => {
    const store = new Map<string, string>([["composio_catalog:v1", JSON.stringify(CATALOG)]]);
    const kv = { get: async (k: string) => store.get(k) ?? null, put: async (k: string, v: string) => void store.set(k, v) };
    const fetchImpl = (() => {
      throw new Error("API nahi chalni chahiye");
    }) as unknown as typeof fetch;
    expect(await getCatalog(kv, "key", fetchImpl)).toHaveLength(5);
  });
  it("cache khaali ho to API se laata hai aur save karta hai", async () => {
    const store = new Map<string, string>();
    const kv = { get: async (k: string) => store.get(k) ?? null, put: async (k: string, v: string) => void store.set(k, v) };
    const fetchImpl = (async () =>
      new Response(JSON.stringify({ items: [{ slug: "zoom", name: "Zoom" }], next_cursor: null }), { status: 200 })) as unknown as typeof fetch;
    const out = await getCatalog(kv, "key", fetchImpl);
    expect(out).toEqual([{ slug: "zoom", name: "Zoom" }]);
    expect(store.has("composio_catalog:v1")).toBe(true);
  });
});
