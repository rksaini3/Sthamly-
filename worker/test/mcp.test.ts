// MCP JSON-RPC aur Composio Shopify connect: protocol shapes, tools, aur secrets ka sahi istemal.
import { describe, expect, it, vi } from "vitest";
import { dispatch, type ToolContext } from "../src/mcp/protocol";
import { createShopifyConnectLink, COMPOSIO_BASE } from "../src/composio/client";
import { ApiError } from "../src/errors";

const noSecrets: ToolContext = { userId: "user-1", env: {} as any };
const withSecrets: ToolContext = {
  userId: "user-1",
  env: { COMPOSIO_API_KEY: "test-key", COMPOSIO_SHOPIFY_AUTH_CONFIG_ID: "ac_shopify" } as any,
};

describe("MCP dispatch", () => {
  it("initialize version aur tools capability deta hai", async () => {
    const out = (await dispatch({ jsonrpc: "2.0", id: 1, method: "initialize", params: {} }, noSecrets)) as any;
    expect(out.result.protocolVersion).toBe("2025-06-18");
    expect(out.result.capabilities).toEqual({ tools: {} });
    expect(out.result.serverInfo.name).toBe("sthamly");
  });

  it("tools/list mein dono Shopify tools hain, handler nahi dikhta", async () => {
    const out = (await dispatch({ jsonrpc: "2.0", id: "a", method: "tools/list" }, noSecrets)) as any;
    expect(out.result.tools.map((t: any) => t.name)).toEqual(["shopify_status", "shopify_connect"]);
    expect(out.result.tools[0].handler).toBeUndefined();
  });

  it("shopify_connect: secrets na hon to set-up message, link nahi", async () => {
    const out = (await dispatch(
      { jsonrpc: "2.0", id: 2, method: "tools/call", params: { name: "shopify_connect", arguments: {} } },
      noSecrets,
    )) as any;
    const payload = JSON.parse(out.result.content[0].text);
    expect(payload.ok).toBe(false);
    expect(payload.connect_url).toBeUndefined();
  });

  it("aisa tool nahi hai to -32602", async () => {
    const out = (await dispatch({ jsonrpc: "2.0", id: 3, method: "tools/call", params: { name: "nope" } }, noSecrets)) as any;
    expect(out.error.code).toBe(-32602);
  });

  it("notification par koi jawab nahi (null)", async () => {
    expect(await dispatch({ jsonrpc: "2.0", method: "notifications/initialized" }, noSecrets)).toBeNull();
  });

  it("anjaan method par -32601, galat shape par -32600", async () => {
    expect(((await dispatch({ jsonrpc: "2.0", id: 4, method: "foo/bar" }, noSecrets)) as any).error.code).toBe(-32601);
    expect(((await dispatch({ id: 5, method: 42 }, noSecrets)) as any).error.code).toBe(-32600);
  });
});

describe("createShopifyConnectLink", () => {
  it("sahi endpoint, key header, aur body bhejta hai; redirect_url lautata hai", async () => {
    const fetchMock = vi.fn(async () =>
      new Response(JSON.stringify({ redirect_url: "https://connect.composio.dev/abc" }), { status: 201 }),
    );
    const url = await createShopifyConnectLink(
      { apiKey: "test-key", shopifyAuthConfigId: "ac_shopify" },
      "user-1",
      fetchMock as any,
    );
    expect(url).toBe("https://connect.composio.dev/abc");
    const [calledUrl, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(calledUrl).toBe(`${COMPOSIO_BASE}/connected_accounts/link`);
    expect((init.headers as Record<string, string>)["x-api-key"]).toBe("test-key");
    expect(JSON.parse(init.body as string)).toEqual({ auth_config_id: "ac_shopify", user_id: "user-1" });
  });

  it("Composio error par generic ApiError, raw body nahi", async () => {
    const fetchMock = vi.fn(async () => new Response("secret internal detail", { status: 500 }));
    await expect(
      createShopifyConnectLink({ apiKey: "k", shopifyAuthConfigId: "a" }, "u", fetchMock as any),
    ).rejects.toBeInstanceOf(ApiError);
  });

  it("non-https redirect ko reject karta hai", async () => {
    const fetchMock = vi.fn(async () => new Response(JSON.stringify({ redirect_url: "http://evil.example/x" }), { status: 201 }));
    await expect(
      createShopifyConnectLink({ apiKey: "k", shopifyAuthConfigId: "a" }, "u", fetchMock as any),
    ).rejects.toBeInstanceOf(ApiError);
  });
});
