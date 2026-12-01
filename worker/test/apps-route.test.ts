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

  it("jo platform manzoor nahi (jaise gmail) to 'jaldi aayega'", async () => {
    const env = { COMPOSIO_API_KEY: "k", COMPOSIO_AUTH_CONFIG_SHOPIFY: "ac" } as any;
    const out = (await (await handleApps(post({ slug: "gmail" }), env)).json()) as any;
    expect(out.ok).toBe(false);
    expect(out.message).toContain("जल्द");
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
