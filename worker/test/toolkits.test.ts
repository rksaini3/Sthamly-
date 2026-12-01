// Composio toolkit list: search, featured sorting, input limits, aur sanitized output.
import { describe, expect, it, vi } from "vitest";
import { listToolkits, normalizeListInput } from "../src/composio/toolkits";
import { COMPOSIO_BASE } from "../src/composio/client";
import { ApiError } from "../src/errors";

const sample = {
  items: [
    {
      slug: "gmail",
      name: "Gmail",
      composio_managed_auth_schemes: ["OAUTH2"],
      meta: { logo: "https://cdn.example/gmail.png", categories: [{ name: "Email" }] },
    },
    {
      slug: "shopify",
      name: "Shopify",
      composio_managed_auth_schemes: ["OAUTH2"],
      meta: { logo: "https://cdn.example/shopify.png", categories: [{ name: "E-commerce" }] },
    },
    {
      slug: "bad",
      name: "Bad logo",
      composio_managed_auth_schemes: [],
      meta: { logo: "http://insecure.example/x.png", categories: [] },
    },
  ],
  next_cursor: "cur_2",
};

const ok = () => vi.fn(async () => new Response(JSON.stringify(sample), { status: 200 }));

describe("normalizeListInput", () => {
  it("search kaatta, limit seema, galat cursor hataya", () => {
    const n = normalizeListInput({ search: "  pay ", limit: "999", cursor: "x".repeat(300) }, "k");
    expect(n.search).toBe("pay");
    expect(n.limit).toBe(50);
    expect(n.cursor).toBeNull();
  });
  it("default limit 20", () => {
    expect(normalizeListInput({}, "k").limit).toBe(20);
  });
});

describe("listToolkits", () => {
  it("sahi URL, key header, aur search/cursor bhejta hai", async () => {
    const f = ok();
    await listToolkits({ apiKey: "k", search: "gmail", limit: 10, cursor: "c1", role: "general" }, f as any);
    const [url, init] = f.mock.calls[0] as unknown as [string, RequestInit];
    expect(url.startsWith(`${COMPOSIO_BASE}/toolkits?`)).toBe(true);
    expect(url).toContain("search=gmail");
    expect(url).toContain("cursor=c1");
    expect(url).toContain("limit=10");
    expect((init.headers as Record<string, string>)["x-api-key"]).toBe("k");
  });

  it("jab search na ho to jaroori platforms upar aate hain", async () => {
    const page = await listToolkits({ apiKey: "k", search: "", limit: 20, cursor: null, role: "seller" }, ok() as any);
    expect(page.items[0]?.slug).toBe("shopify");
    expect(page.items[0]?.featured).toBe(true);
    expect(page.nextCursor).toBe("cur_2");
  });

  it("sirf https logo, aur categories/auth flags sanitized", async () => {
    const page = await listToolkits({ apiKey: "k", search: "", limit: 20, cursor: null, role: "general" }, ok() as any);
    const bad = page.items.find((i) => i.slug === "bad");
    expect(bad?.logo).toBeNull();
    expect(bad?.composioManaged).toBe(false);
    const gmail = page.items.find((i) => i.slug === "gmail");
    expect(gmail?.categories).toEqual(["Email"]);
    expect(gmail?.composioManaged).toBe(true);
    expect(JSON.stringify(page)).not.toContain("OAUTH2");
  });

  it("Composio error par generic ApiError", async () => {
    const f = vi.fn(async () => new Response("internal", { status: 500 }));
    await expect(listToolkits({ apiKey: "k", search: "", limit: 20, cursor: null, role: "general" }, f as any)).rejects.toBeInstanceOf(ApiError);
  });
});

describe("role-based featured", () => {
  const roleSample = {
    items: [
      { slug: "github", name: "GitHub", composio_managed_auth_schemes: ["OAUTH2"], meta: { logo: "https://c.example/g.png", categories: [] } },
      { slug: "shopify", name: "Shopify", composio_managed_auth_schemes: ["OAUTH2"], meta: { logo: "https://c.example/s.png", categories: [] } },
      { slug: "vercel", name: "Vercel", composio_managed_auth_schemes: ["OAUTH2"], meta: { logo: "https://c.example/v.png", categories: [] } },
    ],
    next_cursor: null,
  };
  const f = () => vi.fn(async () => new Response(JSON.stringify(roleSample), { status: 200 }));

  it("developer role mein github/vercel upar aate hain, shopify nahi", async () => {
    const page = await listToolkits({ apiKey: "k", search: "", limit: 20, cursor: null, role: "developer" }, f() as any);
    expect(page.items.slice(0, 2).map((i) => i.slug).sort()).toEqual(["github", "vercel"]);
    expect(page.items.find((i) => i.slug === "shopify")?.featured).toBe(false);
  });

  it("seller role mein shopify featured hai", async () => {
    const page = await listToolkits({ apiKey: "k", search: "", limit: 20, cursor: null, role: "seller" }, f() as any);
    expect(page.items[0]?.slug).toBe("shopify");
  });

  it("galat role general par fallback", () => {
    expect(normalizeListInput({ role: "hacker" }, "k").role).toBe("general");
    expect(normalizeListInput({ role: "developer" }, "k").role).toBe("developer");
  });
});
