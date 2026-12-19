import { describe, expect, it } from "vitest";
import { cleanAgentApps, defaultAppsFor, withAgentInstructions, CUSTOM_AGENT_APPS_MAX } from "../src/customAgents";
import { featuredFor } from "../src/composio/featured";
import { verifyToolkitSlugs } from "../src/composio/toolkits";
import { parseDraft } from "../src/customAgentDraft";
import { createMcpSession } from "../src/composio/mcpSession";

describe("cleanAgentApps", () => {
  it("sahi slugs ko dedupe karke lautata hai", () => {
    expect(cleanAgentApps(["gmail", "googlecalendar", "gmail"])).toEqual(["gmail", "googlecalendar"]);
  });

  it("khaali list ko 'koi app nahi' ki tarah lautata hai", () => {
    expect(cleanAgentApps([])).toEqual([]);
  });

  it("array na ho to galat", () => {
    expect(() => cleanAgentApps("gmail")).toThrow();
  });

  it("ajeeb akshar wale naam ko mana karta hai", () => {
    expect(() => cleanAgentApps(["gmail; drop"])).toThrow();
    expect(() => cleanAgentApps(["GMAIL"])).toThrow();
    expect(() => cleanAgentApps([42])).toThrow();
  });

  it("bahut zyada apps par ruk jaata hai", () => {
    const many = Array.from({ length: CUSTOM_AGENT_APPS_MAX + 1 }, (_, i) => `app_${i}`);
    expect(() => cleanAgentApps(many)).toThrow();
  });
});

describe("withAgentInstructions", () => {
  it("khaali nirdesh par messages nahi badalte", () => {
    const msgs = [{ role: "user", content: "hi" }];
    expect(withAgentInstructions(msgs, "   ")).toBe(msgs);
  });

  it("nirdesh system block ke roop mein pehle system ke baad jaata hai", () => {
    const msgs = [
      { role: "system", content: "base" },
      { role: "user", content: "hi" },
    ];
    const out = withAgentInstructions(msgs, "सिर्फ़ कोड लिखो");
    expect(out[1]?.role).toBe("system");
    expect(out[1]?.content).toContain("सिर्फ़ कोड लिखो");
    expect(out).toHaveLength(3);
  });
});

describe("createMcpSession toolkits scope", () => {
  function fakeFetch(captured: { body?: string }): typeof fetch {
    return (async (_url: unknown, init?: RequestInit) => {
      captured.body = String(init?.body ?? "");
      return new Response(
        JSON.stringify({ mcp: { url: "https://example.com/mcp", headers: {} } }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      );
    }) as unknown as typeof fetch;
  }

  it("toolkits na ho to purana body (user_id) hi jaata hai", async () => {
    const cap: { body?: string } = {};
    await createMcpSession("u1", "key", fakeFetch(cap));
    expect(JSON.parse(cap.body ?? "{}")).toEqual({ user_id: "u1" });
  });

  it("toolkits diye ho to enable list ke saath jaata hai", async () => {
    const cap: { body?: string } = {};
    await createMcpSession("u1", "key", fakeFetch(cap), ["gmail"]);
    expect(JSON.parse(cap.body ?? "{}")).toEqual({ user_id: "u1", toolkits: { enable: ["gmail"] } });
  });

  it("khaali list ka matlab koi app nahi (enable: [])", async () => {
    const cap: { body?: string } = {};
    await createMcpSession("u1", "key", fakeFetch(cap), []);
    expect(JSON.parse(cap.body ?? "{}")).toEqual({ user_id: "u1", toolkits: { enable: [] } });
  });
});

describe("defaultAppsFor", () => {
  it("student agent ko study shreni ke apps milte hain", () => {
    expect(defaultAppsFor("Student Helper", "पढ़ाई में मदद")).toEqual([...featuredFor("study")]);
  });

  it("hindi naam se bhi pehchan hoti hai", () => {
    expect(defaultAppsFor("छात्र सहायक", "")).toEqual([...featuredFor("study")]);
  });

  it("pehchan na ho to khaali (user khud chune)", () => {
    expect(defaultAppsFor("Random Bot", "kuch bhi")).toEqual([]);
  });
});

describe("verifyToolkitSlugs", () => {
  // Fake catalog: sirf in slugs ko "maujood" maana jaata hai.
  function catalogFetch(known: string[]): typeof fetch {
    return (async (url: unknown) => {
      const u = new URL(String(url));
      const search = u.searchParams.get("search") ?? "";
      const items = known.filter((k) => k === search).map((slug) => ({ slug, name: slug, logo: null, categories: [], featured: true, composio_managed: true }));
      return new Response(JSON.stringify({ items, next_cursor: null }), { status: 200, headers: { "Content-Type": "application/json" } });
    }) as unknown as typeof fetch;
  }

  it("catalog mein na hone wale slug hata deta hai", async () => {
    const out = await verifyToolkitSlugs(["notion", "fakeapp"], "key", catalogFetch(["notion"]));
    expect(out).toEqual(["notion"]);
  });

  it("key na ho to list jaisi hai waisi", async () => {
    expect(await verifyToolkitSlugs(["notion", "fakeapp"], undefined)).toEqual(["notion", "fakeapp"]);
  });

  it("catalog ka error ho to list na badle", async () => {
    const broken = (async () => new Response("boom", { status: 500 })) as unknown as typeof fetch;
    expect(await verifyToolkitSlugs(["notion"], "key", broken)).toEqual(["notion"]);
  });
});

describe("draft role", () => {
  it("valid role JSON se lautata hai", () => {
    const raw = '{"instructions":"x","tools":{},"language":"hi","starters":["a","b","c"],"role":"study"}';
    expect(parseDraft(raw, "Helper").role).toBe("study");
  });

  it("galat ya gayab role par null", () => {
    const raw = '{"instructions":"x","tools":{},"language":"hi","starters":["a","b","c"],"role":"astronaut"}';
    expect(parseDraft(raw, "Helper").role).toBeNull();
    expect(parseDraft("{}", "Helper").role).toBeNull();
  });
});
