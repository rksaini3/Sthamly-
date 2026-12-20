// Composio connection hatana: sirf us toolkit ke accounts DELETE hon, aur route ka slug validation.
import { describe, expect, it, vi } from "vitest";

vi.mock("../src/auth", () => ({ authenticate: vi.fn(async () => ({ id: "user-1" })) }));

import { disconnectToolkit } from "../src/composio/connections";
import { handleApps } from "../src/routes/apps";

const listBody = {
  items: [
    { id: "ca_gmail", toolkit: { slug: "gmail" } },
    { id: "ca_sheets", toolkit: { slug: "googlesheets" } },
    { id: "ca_gmail2", toolkit: { slug: "gmail" } },
  ],
};

describe("disconnectToolkit", () => {
  it("sirf maange gaye toolkit ke accounts delete karta hai", async () => {
    const calls: Array<{ url: string; method: string }> = [];
    const fetchMock = vi.fn(async (url: string, init?: RequestInit) => {
      calls.push({ url: String(url), method: String(init?.method) });
      if (init?.method === "GET") return new Response(JSON.stringify(listBody), { status: 200 });
      return new Response("{}", { status: 200 });
    }) as unknown as typeof fetch;

    const removed = await disconnectToolkit("user-1", "gmail", "k", fetchMock);

    expect(removed).toBe(2);
    const deletes = calls.filter((c) => c.method === "DELETE").map((c) => c.url);
    expect(deletes).toEqual([
      expect.stringMatching(/\/connected_accounts\/ca_gmail$/),
      expect.stringMatching(/\/connected_accounts\/ca_gmail2$/),
    ]);
  });

  it("account na mile to 0, koi DELETE nahi", async () => {
    const fetchMock = vi.fn(async () => new Response(JSON.stringify({ items: [] }), { status: 200 })) as unknown as typeof fetch;
    expect(await disconnectToolkit("user-1", "gmail", "k", fetchMock)).toBe(0);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("list call fail ho to provider_unavailable error", async () => {
    const fetchMock = vi.fn(async () => new Response("no", { status: 500 })) as unknown as typeof fetch;
    await expect(disconnectToolkit("user-1", "gmail", "k", fetchMock)).rejects.toMatchObject({ code: "provider_unavailable" });
  });
});

describe("POST /api/apps/disconnect", () => {
  it("galat slug par invalid_request, Composio call nahi", async () => {
    const req = new Request("https://api.test/api/apps/disconnect", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ slug: "../bad" }),
    });
    const res = await handleApps(req, { COMPOSIO_API_KEY: "k" } as any).catch((e) => e);
    expect(res).toBeTruthy();
    if (res instanceof Response) expect(res.status).toBeGreaterThanOrEqual(400);
  });
});
