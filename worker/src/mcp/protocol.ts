// Sthamly MCP: JSON-RPC 2.0 ka pure hissa (koi network ya secret nahi). Route aur auth routes/mcp.ts mein hain।

export const PROTOCOL_VERSION = "2025-06-18";
export const SERVER_INFO = { name: "sthamly", version: "0.1.0" } as const;

export type JsonRpcId = string | number | null;

export type ToolDef = {
  name: string;
  description: string;
  inputSchema: { type: "object"; properties: Record<string, unknown>; additionalProperties: false };
  handler: (args: Record<string, unknown>) => Promise<unknown>;
};

// Abhi ek hi tool: Shopify ka status. Connection baad mein (OAuth ke saath), tab yahan asli tools aayenge।
export const TOOLS: ToolDef[] = [
  {
    name: "shopify_status",
    description: "Batata hai ki user ka Shopify store connect hai ya nahi.",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
    handler: async () => ({ connected: false, message: "Shopify abhi connect nahi hai।" }),
  },
];

type RpcRequest = { jsonrpc?: unknown; id?: unknown; method?: unknown; params?: unknown };

function rpcError(id: JsonRpcId, code: number, message: string) {
  return { jsonrpc: "2.0", id, error: { code, message } };
}

// Ek JSON-RPC message ka jawab. Notification (id nahi) par null (HTTP 202).
export async function dispatch(msg: unknown): Promise<unknown | null> {
  if (typeof msg !== "object" || msg === null || Array.isArray(msg)) {
    return rpcError(null, -32600, "Invalid Request");
  }
  const req = msg as RpcRequest;
  const isNotification = !("id" in req);
  const id = (typeof req.id === "string" || typeof req.id === "number" ? req.id : null) as JsonRpcId;

  if (req.jsonrpc !== "2.0" || typeof req.method !== "string") {
    return isNotification ? null : rpcError(id, -32600, "Invalid Request");
  }
  if (isNotification) return null;

  const params = (typeof req.params === "object" && req.params !== null ? req.params : {}) as Record<string, unknown>;

  switch (req.method) {
    case "initialize":
      return {
        jsonrpc: "2.0",
        id,
        result: { protocolVersion: PROTOCOL_VERSION, capabilities: { tools: {} }, serverInfo: SERVER_INFO },
      };
    case "tools/list":
      return {
        jsonrpc: "2.0",
        id,
        result: {
          tools: TOOLS.map(({ name, description, inputSchema }) => ({ name, description, inputSchema })),
        },
      };
    case "tools/call": {
      const name = typeof params.name === "string" ? params.name : "";
      const tool = TOOLS.find((t) => t.name === name);
      if (!tool) return rpcError(id, -32602, "Aisa tool nahi hai");
      const args = (typeof params.arguments === "object" && params.arguments !== null
        ? params.arguments
        : {}) as Record<string, unknown>;
      const out = await tool.handler(args);
      return {
        jsonrpc: "2.0",
        id,
        result: { content: [{ type: "text", text: JSON.stringify(out) }], isError: false },
      };
    }
    default:
      return rpcError(id, -32601, "Method nahi mila");
  }
}
