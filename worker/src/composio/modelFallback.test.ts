import { describe, expect, it, vi } from "vitest";
import { askModelWithTools } from "./gmailAgent";
import type { Env } from "../env";

const msgs = [{ role: "user" as const, content: "kal 5 baje meeting set karo" }];
const defs = [{ type: "function", function: { name: "t", parameters: { type: "object", properties: {} } } }];

describe("askModelWithTools", () => {
  it("Groq 401 ho to Workers AI ka jawab deta hai", async () => {
    const run = vi.fn().mockResolvedValue({ tool_calls: [{ name: "t", arguments: { a: 1 } }] });
    const env = { GROQ_API_KEY: "bad", AI: { run } } as unknown as Env;
    const bad = vi.fn().mockResolvedValue(new Response('{"error":"Invalid API Key"}', { status: 401 }));
    const out = await askModelWithTools(env, msgs, defs, bad as unknown as typeof fetch);
    expect(out.toolName).toBe("t");
    expect(out.toolArgs).toEqual({ a: 1 });
    expect(run).toHaveBeenCalledOnce();
  });

  it("dono fail hon to Groq ki pehli galti uthati hai", async () => {
    const env = { GROQ_API_KEY: "bad" } as unknown as Env;
    const bad = vi.fn().mockResolvedValue(new Response("nope", { status: 401 }));
    await expect(askModelWithTools(env, msgs, defs, bad as unknown as typeof fetch)).rejects.toThrow(/groq_failed_401/);
  });

  it("Groq chale to Workers AI chhua nahi jaata", async () => {
    const run = vi.fn();
    const env = { GROQ_API_KEY: "ok", AI: { run } } as unknown as Env;
    const good = vi.fn().mockResolvedValue(new Response(JSON.stringify({ choices: [{ message: { content: "hi" } }] }), { status: 200 }));
    const out = await askModelWithTools(env, msgs, [], good as unknown as typeof fetch);
    expect(out.content).toBe("hi");
    expect(run).not.toHaveBeenCalled();
  });
});
