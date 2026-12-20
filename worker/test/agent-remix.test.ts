import { beforeEach, describe, expect, it, vi } from "vitest";

const ask = vi.fn<(env: unknown, opts: { system: string; user: string }) => Promise<string>>();
vi.mock("../src/providers/groq-text", () => ({
  askGroqText: (env: unknown, opts: { system: string; user: string }) => ask(env, opts),
}));

import { remixInstructions, type AgentSnapshot } from "../src/agentShare";
import type { Env } from "../src/env";

const snap: AgentSnapshot = {
  name: "Investor",
  instructions: "आप निवेश सलाहकार हैं। जोखिम कम रखें।",
  tools: [] as unknown as AgentSnapshot["tools"],
  language: "hi" as AgentSnapshot["language"],
  starters: [],
};
const env = { GROQ_API_KEY: "k" } as unknown as Env;

beforeEach(() => {
  ask.mockReset().mockResolvedValue("आप एक सधे हुए निवेश सलाहकार हैं। जोखिम को प्राथमिकता दें।");
});

describe("remixInstructions", () => {
  it("naye, saaf nirdesh lautata hai; naam aur mool bhumika ka prompt mein zikr", async () => {
    const out = await remixInstructions(env, snap);
    expect(out).toContain("निवेश सलाहकार");
    const call = ask.mock.calls[0]?.[1];
    expect(call?.user).toContain("Investor");
    expect(call?.user).toContain("जोखिम कम रखें");
  });
  it("model khaali de ya fail ho to asli nirdesh", async () => {
    ask.mockResolvedValueOnce("   ");
    expect(await remixInstructions(env, snap)).toBe(snap.instructions);
    ask.mockRejectedValueOnce(new Error("boom"));
    expect(await remixInstructions(env, snap)).toBe(snap.instructions);
  });
  it("GROQ key na ho to model call nahi", async () => {
    expect(await remixInstructions({ GROQ_API_KEY: "" } as unknown as Env, snap)).toBe(snap.instructions);
    expect(ask).not.toHaveBeenCalled();
  });
  it("lamba jawab seema par kat jata hai", async () => {
    ask.mockResolvedValueOnce("अ".repeat(5000));
    expect((await remixInstructions(env, snap)).length).toBeLessThanOrEqual(1500);
  });
});
