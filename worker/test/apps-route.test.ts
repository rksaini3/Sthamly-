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

  it("store ke alawa app (gmail) MCP connect se link paata hai", async () => {
    const calls: string[] = [];
    const fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
      calls.push(String(url));
      const body = JSON.parse(String(init?.body ?? "{}")) as { method?: string };
      if (String(url).endsWith("/tool_router/session")) {
        return new Response(JSON.stringify({ mcp: { url: "https://mcp.example/s", headers: { "x-api-key": "k" } } }), { status: 201 });
      }
      if (body.method === "initialize") return new Response('{"result":{}}', { status: 200 });
      if (body.method === "tools/call") {
        const data = { data: { results: { gmail: { redirect_url: "https://connect.composio.dev/g" } } } };
        return new Response(JSON.stringify({ result: { content: [{ type: "text", text: JSON.stringify(data) }] } }), { status: 200 });
      }
      return new Response('{"result":{"tools":[]}}', { status: 200 });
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
    expect(calls.some((u) => u.endsWith("/tool_router/session"))).toBe(true);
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
