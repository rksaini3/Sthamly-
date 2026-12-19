import { describe, expect, it } from "vitest";
import { cleanAgentApps, defaultAppsFor, withAgentInstructions, CUSTOM_AGENT_APPS_MAX } from "../src/customAgents";
import { featuredFor } from "../src/composio/featured";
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

import { freshenYears } from "../src/customAgentDraft";

describe("freshenYears", () => {
  const now = new Date("2026-12-19T09:00:00Z");
  it("purana saal aaj ke saal se badalta hai", () => {
    expect(freshenYears("2024 के पहले क्वार्टर का नतीजा", now)).toBe("2026 के पहले क्वार्टर का नतीजा");
  });
  it("aaj ya aage ka saal aur doosri sankhya nahi chhedta", () => {
    expect(freshenYears("2026 aur 2027 ka plan, 20240 rupaye", now)).toBe("2026 aur 2027 ka plan, 20240 rupaye");
  });
});
