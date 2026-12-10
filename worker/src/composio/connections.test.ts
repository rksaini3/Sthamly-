import { describe, expect, it } from "vitest";
import { executeComposioTool, listActiveToolkits } from "./connections";

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
}

describe("listActiveToolkits", () => {
  it("ACTIVE accounts ke toolkit slugs lautaata hai, dobara nahi", async () => {
    const f = (async () =>
      json({
        items: [
          { status: "ACTIVE", toolkit: { slug: "gmail" } },
          { status: "ACTIVE", toolkit: { slug: "gmail" } },
          { status: "ACTIVE", toolkit: { slug: "notion" } },
        ],
      })) as typeof fetch;
    expect(await listActiveToolkits("u1", "k", f)).toEqual(["gmail", "notion"]);
  });

  it("user_ids aur statuses query mein jaate hain", async () => {
    let seen = "";
    const f = (async (url: string) => {
      seen = String(url);
      return json({ items: [] });
    }) as typeof fetch;
    await listActiveToolkits("u1", "k", f);
    expect(seen).toContain("user_ids=u1");
    expect(seen).toContain("statuses=ACTIVE");
  });
});

describe("executeComposioTool", () => {
  it("successful run par ok=true aur data", async () => {
    let body = "";
    const f = (async (_u: string, init?: RequestInit) => {
      body = String(init?.body);
      return json({ data: { id: "m1" }, successful: true, error: null });
    }) as typeof fetch;
    const out = await executeComposioTool("GMAIL_SEND_EMAIL", "u1", { to: "a@b.c" }, "k", f);
    expect(out).toEqual({ ok: true, data: { id: "m1" }, error: null });
    expect(JSON.parse(body)).toEqual({ user_id: "u1", arguments: { to: "a@b.c" } });
  });

  it("successful=false par ok=false, error ke saath", async () => {
    const f = (async () => json({ successful: false, error: "not allowed" })) as typeof fetch;
    const out = await executeComposioTool("X", "u1", {}, "k", f);
    expect(out.ok).toBe(false);
    expect(out.error).toBe("not allowed");
  });

  it("network fail par throw nahi karta", async () => {
    const f = (async () => {
      throw new Error("down");
    }) as typeof fetch;
    const out = await executeComposioTool("X", "u1", {}, "k", f);
    expect(out.ok).toBe(false);
  });
});
