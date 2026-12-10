import { describe, expect, it } from "vitest";
import { callMcpTool, listMcpTools, parseRpcBody } from "./mcpClient";

const session = { url: "https://mcp.example/x", headers: { "x-api-key": "k" } };

function fakeFetch(handler: (body: { method: string }) => string): typeof fetch {
  return (async (_url: unknown, init?: RequestInit) => {
    const body = JSON.parse(String(init?.body)) as { method: string };
    return new Response(handler(body), { status: 200, headers: { "content-type": "application/json" } });
  }) as unknown as typeof fetch;
}

describe("parseRpcBody", () => {
  it("JSON aur SSE dono padhta hai", () => {
    expect(parseRpcBody('{"result":{"a":1}}')).toEqual({ result: { a: 1 } });
    expect(parseRpcBody('event: message\ndata: {"result":{"b":2}}\n\n')).toEqual({ result: { b: 2 } });
    expect(parseRpcBody("garbage")).toBeNull();
  });
});

describe("listMcpTools", () => {
  it("tools ki list lautata hai", async () => {
    const f = fakeFetch((b) =>
      b.method === "initialize"
        ? '{"result":{}}'
        : '{"result":{"tools":[{"name":"COMPOSIO_SEARCH_TOOLS","description":"s","inputSchema":{"type":"object"}}]}}',
    );
    const tools = await listMcpTools(session, f);
    expect(tools.map((t) => t.name)).toEqual(["COMPOSIO_SEARCH_TOOLS"]);
  });
});

describe("callMcpTool", () => {
  it("error par ok=false, throw nahi", async () => {
    const f = fakeFetch(() => '{"error":{"message":"x"}}');
    const r = await callMcpTool(session, "T", {}, f);
    expect(r.ok).toBe(false);
  });
  it("safal result", async () => {
    const f = fakeFetch(() => '{"result":{"content":[{"type":"text","text":"ok"}]}}');
    const r = await callMcpTool(session, "T", {}, f);
    expect(r.ok).toBe(true);
  });
});
