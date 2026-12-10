// /api/apps route: connect ke rules (secret set, platform manzoor, galat slug)।
import { describe, expect, it, vi } from "vitest";

vi.mock("../src/auth", () => ({ authenticate: vi.fn(async () => ({ id: "user-1" })) }));

import { handleApps } from "../src/routes/apps";

const post = (body: unknown) =>
  new Request("https://api.test/api/apps/connect", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

describe("POST /api/apps/connect", () => {
  it("secret set nahi to safe message, koi link nahi", async () => {
    const res = await handleApps(post({ slug: "shopify" }), {} as any);
    const out = (await res.json()) as any;
    expect(out.ok).toBe(false);
    expect(out.connect_url).toBeUndefined();
  });

  it("galat slug par 'jaldi aayega'", async () => {
    const env = { COMPOSIO_API_KEY: "k", COMPOSIO_AUTH_CONFIG_SHOPIFY: "ac" } as any;
    const out = (await (await handleApps(post({ slug: "../bad" }), env)).json()) as any;
    expect(out.ok).toBe(false);
    expect(out.message).toContain("जल्द");
  });

  it("store ke alawa app (gmail) managed auth se link paata hai", async () => {
    const calls: string[] = [];
    const fetchMock = vi.fn(async (url: string) => {
      calls.push(String(url));
      if (String(url).endsWith("/auth_configs")) {
        return new Response(JSON.stringify({ auth_config: { id: "ac_gmail1" } }), { status: 201 });
      }
      return new Response(JSON.stringify({ redirect_url: "https://connect.composio.dev/g" }), { status: 201 });
    });
    vi.stubGlobal("fetch", fetchMock);
    const kv = new Map<string, string>();
    const env = {
      COMPOSIO_API_KEY: "k",
      STATE: { get: async (k: string) => kv.get(k) ?? null, put: async (k: string, v: string) => void kv.set(k, v) },
    } as any;
    const out = (await (await handleApps(post({ slug: "gmail" }), env)).json()) as any;
    vi.unstubAllGlobals();
    expect(out).toEqual({ ok: true, connect_url: "https://connect.composio.dev/g" });
    expect(calls.some((u) => u.endsWith("/auth_configs"))).toBe(true);
  });

  it("auth config set ho to Composio se link", async () => {
    const fetchMock = vi.fn(async () => new Response(JSON.stringify({ redirect_url: "https://connect.composio.dev/x" }), { status: 201 }));
    vi.stubGlobal("fetch", fetchMock);
    const env = { COMPOSIO_API_KEY: "k", COMPOSIO_AUTH_CONFIG_SHOPIFY: "ac" } as any;
    const out = (await (await handleApps(post({ slug: "shopify" }), env)).json()) as any;
    vi.unstubAllGlobals();
    expect(out).toEqual({ ok: true, connect_url: "https://connect.composio.dev/x" });
  });
});
