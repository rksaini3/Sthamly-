import { describe, expect, it } from "vitest";
import { ensureManagedAuthConfig } from "./managedAuth";

function memKv(): KVNamespace {
  const m = new Map<string, string>();
  return {
    get: async (k: string) => m.get(k) ?? null,
    put: async (k: string, v: string) => {
      m.set(k, v);
    },
  } as unknown as KVNamespace;
}

describe("ensureManagedAuthConfig", () => {
  it("bad slug par null, fetch nahi", async () => {
    let called = false;
    const f = (async () => {
      called = true;
      return new Response("{}");
    }) as typeof fetch;
    expect(await ensureManagedAuthConfig("../x", "k", memKv(), f)).toBeNull();
    expect(called).toBe(false);
  });

  it("naya config banata hai aur KV mein rakhta hai", async () => {
    const kv = memKv();
    const f = (async () =>
      new Response(JSON.stringify({ auth_config: { id: "ac_abc123" } }), { status: 200 })) as typeof fetch;
    expect(await ensureManagedAuthConfig("gmail", "k", kv, f)).toBe("ac_abc123");
    expect(await kv.get("composio_ac:gmail")).toBe("ac_abc123");
  });

  it("cache ho to fetch nahi karta", async () => {
    const kv = memKv();
    await kv.put("composio_ac:gmail", "ac_cached");
    let called = false;
    const f = (async () => {
      called = true;
      return new Response("{}");
    }) as typeof fetch;
    expect(await ensureManagedAuthConfig("gmail", "k", kv, f)).toBe("ac_cached");
    expect(called).toBe(false);
  });

  it("galat id ya error par null", async () => {
    const f = (async () => new Response(JSON.stringify({ auth_config: { id: "xyz" } }), { status: 200 })) as typeof fetch;
    expect(await ensureManagedAuthConfig("gmail", "k", memKv(), f)).toBeNull();
    const bad = (async () => new Response("no", { status: 400 })) as typeof fetch;
    expect(await ensureManagedAuthConfig("gmail", "k", memKv(), bad)).toBeNull();
  });
});
