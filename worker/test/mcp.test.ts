// MCP JSON-RPC: protocol ke basic mode, tools, aur galat input.
import { describe, expect, it } from "vitest";
import { dispatch } from "../src/mcp/protocol";

describe("MCP dispatch", () => {
  it("initialize version aur tools capability deta hai", async () => {
    const out = (await dispatch({ jsonrpc: "2.0", id: 1, method: "initialize", params: {} })) as any;
    expect(out.id).toBe(1);
    expect(out.result.protocolVersion).toBe("2025-06-18");
    expect(out.result.capabilities).toEqual({ tools: {} });
    expect(out.result.serverInfo.name).toBe("sthamly");
  });

  it("tools/list mein shopify_status hai, handler nahi dikhta", async () => {
    const out = (await dispatch({ jsonrpc: "2.0", id: "a", method: "tools/list" })) as any;
    expect(out.result.tools.map((t: any) => t.name)).toEqual(["shopify_status"]);
    expect(out.result.tools[0].handler).toBeUndefined();
  });

  it("tools/call shopify_status jawab deta hai", async () => {
    const out = (await dispatch({
      jsonrpc: "2.0",
      id: 2,
      method: "tools/call",
      params: { name: "shopify_status", arguments: {} },
    })) as any;
    const payload = JSON.parse(out.result.content[0].text);
    expect(payload.connected).toBe(false);
  });

  it("aisa tool nahi hai to error", async () => {
    const out = (await dispatch({ jsonrpc: "2.0", id: 3, method: "tools/call", params: { name: "nope" } })) as any;
    expect(out.error.code).toBe(-32602);
  });

  it("notification par koi jawab nahi (null)", async () => {
    expect(await dispatch({ jsonrpc: "2.0", method: "notifications/initialized" })).toBeNull();
  });

  it("anjaan method par -32601", async () => {
    const out = (await dispatch({ jsonrpc: "2.0", id: 4, method: "foo/bar" })) as any;
    expect(out.error.code).toBe(-32601);
  });

  it("galat shape par -32600", async () => {
    const out = (await dispatch({ id: 5, method: 42 })) as any;
    expect(out.error.code).toBe(-32600);
  });
});
