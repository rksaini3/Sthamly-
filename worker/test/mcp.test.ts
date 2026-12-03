// MCP JSON-RPC aur platform connect: protocol shapes, generic tools, aur secrets ka sahi istemal।
import { describe, expect, it, vi } from "vitest";
import { dispatch, type ToolContext } from "../src/mcp/protocol";
import { createConnectLink, COMPOSIO_BASE } from "../src/composio/client";
import { isPlatform, PLATFORMS } from "../src/composio/platforms";
import { ApiError } from "../src/errors";

const noSecrets: ToolContext = { userId: "user-1", env: {} as any };
const allSet: ToolContext = {
  userId: "user-1",
  env: {
    COMPOSIO_API_KEY: "test-key",
    COMPOSIO_AUTH_CONFIG_SHOPIFY: "ac_shopify",
    COMPOSIO_AUTH_CONFIG_AMAZON: "ac_amazon",
  } as any,
};

const call = (name: string, args: Record<string, unknown>, ctx: ToolContext) =>
  dispatch({ jsonrpc: "2.0", id: 1, method: "tools/call", params: { name, arguments: args } }, ctx) as Promise<any>;

describe("MCP dispatch", () => {
  it("initialize version aur tools capability deta hai", async () => {
    const out = (await dispatch({ jsonrpc: "2.0", id: 1, method: "initialize", params: {} }, noSecrets)) as any;
    expect(out.result.protocolVersion).toBe("2025-06-18");
    expect(out.result.capabilities).toEqual({ tools: {} });
    expect(out.result.serverInfo.name).toBe("sthamly");
  });

  it("tools/list mein generic tools hain, kisi ek company ke naam par nahi", async () => {
    const out = (await dispatch({ jsonrpc: "2.0", id: "a", method: "tools/list" }, noSecrets)) as any;
    const names = out.result.tools.map((t: any) => t.name);
    expect(names).toEqual(expect.arrayContaining(["platforms_list", "store_connect", "farm_mandi_prices", "farm_weather_forecast"]));
    const connect = out.result.tools.find((t: any) => t.name === "store_connect");
    expect(connect.inputSchema.properties.platform.enum).toEqual([...PLATFORMS]);
    expect(out.result.tools[0].handler).toBeUndefined();
  });

  it("platforms_list sirf configured true/false deta hai, koi secret nahi", async () => {
    const out = await call("platforms_list", {}, allSet);
    const payload = JSON.parse(out.result.content[0].text);
    expect(payload.platforms).toEqual([
      { id: "shopify", configured: true },
      { id: "amazon", configured: true },
      { id: "flipkart", configured: false },
      { id: "meesho", configured: false },
    ]);
    expect(JSON.stringify(payload)).not.toContain("test-key");
    expect(JSON.stringify(payload)).not.toContain("ac_shopify");
  });

  it("store_connect: platform set nahi to link nahi, aur message", async () => {
    const payload = JSON.parse((await call("store_connect", { platform: "flipkart" }, allSet)).result.content[0].text);
    expect(payload.ok).toBe(false);
    expect(payload.connect_url).toBeUndefined();
  });

  it("store_connect: galat platform reject", async () => {
    const payload = JSON.parse((await call("store_connect", { platform: "ebay" }, allSet)).result.content[0].text);
    expect(payload.ok).toBe(false);
  });

  it("aisa tool nahi hai to -32602, notification par null", async () => {
    expect(((await call("nope", {}, allSet)) as any).error.code).toBe(-32602);
    expect(await dispatch({ jsonrpc: "2.0", method: "notifications/initialized" }, noSecrets)).toBeNull();
  });

  it("anjaan method -32601, galat shape -32600", async () => {
    expect(((await dispatch({ jsonrpc: "2.0", id: 4, method: "foo/bar" }, noSecrets)) as any).error.code).toBe(-32601);
    expect(((await dispatch({ id: 5, method: 42 }, noSecrets)) as any).error.code).toBe(-32600);
  });
});

describe("isPlatform", () => {
  it("sirf supported platform manzoor", () => {
    expect(isPlatform("amazon")).toBe(true);
    expect(isPlatform("ebay")).toBe(false);
    expect(isPlatform(undefined)).toBe(false);
  });
});

describe("createConnectLink", () => {
  it("sahi endpoint, key header, aur body; redirect_url lautata hai", async () => {
    const fetchMock = vi.fn(async () =>
      new Response(JSON.stringify({ redirect_url: "https://connect.composio.dev/abc" }), { status: 201 }),
    );
    const url = await createConnectLink({ apiKey: "test-key", authConfigId: "ac_amazon" }, "user-1", fetchMock as any);
    expect(url).toBe("https://connect.composio.dev/abc");
    const [calledUrl, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(calledUrl).toBe(`${COMPOSIO_BASE}/connected_accounts/link`);
    expect((init.headers as Record<string, string>)["x-api-key"]).toBe("test-key");
    expect(JSON.parse(init.body as string)).toEqual({ auth_config_id: "ac_amazon", user_id: "user-1" });
  });

  it("Composio error par generic ApiError, raw body nahi", async () => {
    const fetchMock = vi.fn(async () => new Response("internal detail", { status: 500 }));
    await expect(createConnectLink({ apiKey: "k", authConfigId: "a" }, "u", fetchMock as any)).rejects.toBeInstanceOf(ApiError);
  });

  it("non-https redirect reject", async () => {
    const fetchMock = vi.fn(async () => new Response(JSON.stringify({ redirect_url: "http://x.example" }), { status: 201 }));
    await expect(createConnectLink({ apiKey: "k", authConfigId: "a" }, "u", fetchMock as any)).rejects.toBeInstanceOf(ApiError);
  });
});
