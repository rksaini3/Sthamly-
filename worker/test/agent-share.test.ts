import { describe, expect, it } from "vitest";
import { cleanSnapshot, snapshotOf } from "../src/agentShare";

describe("agent share snapshot", () => {
  it("snapshot mein apps ya owner ki jaankari nahi jaati", () => {
    const snap = snapshotOf({
      name: "Investor",
      instructions: "आप निवेश सलाहकार हैं।",
      tools: { web_search: true, citations: true, style_check: false, code_format: false },
      language: "hinglish",
      starters: ["a", "b", "c"],
      // @ts-expect-error: extra fields (apps, user_id) snapshot mein nahi aane chahiye
      apps: ["gmail"],
      user_id: "u1",
    });
    expect(Object.keys(snap).sort()).toEqual(["instructions", "language", "name", "starters", "tools"]);
    expect(JSON.stringify(snap)).not.toContain("gmail");
    expect(JSON.stringify(snap)).not.toContain("u1");
  });

  it("DB mein gadbad ho to bhi saaf copy banti hai", () => {
    const clean = cleanSnapshot({ name: "  Ravi  ", instructions: "x", tools: { web_search: "yes" }, language: "zz", starters: "bad" });
    expect(clean.name).toBe("Ravi");
    expect(clean.tools.web_search).toBe(false);
    expect(clean.language).toBe("hi");
    expect(Array.isArray(clean.starters)).toBe(true);
  });
});

describe("agent share link stays the same", () => {
  const agent = {
    id: "11111111-1111-4111-8111-111111111111",
    name: "Investor",
    instructions: "आप निवेश सलाहकार हैं।",
    tools: { web_search: true, citations: true, style_check: false, code_format: false },
    language: "hinglish",
    starters: ["a", "b", "c"],
    apps: [],
    created_at: "",
    updated_at: "",
  } as const;

  function fakeDb(rows: Array<{ token: string; expires_at: string; revoked_at: string | null }>) {
    const calls: Array<{ op: string; table: string; q: string; body?: unknown }> = [];
    const db = {
      async select(table: string, q: string) {
        calls.push({ op: "select", table, q });
        return rows.filter((r) => r.revoked_at === null);
      },
      async update(table: string, q: string, body: unknown) {
        calls.push({ op: "update", table, q, body });
        return [];
      },
      async insert(table: string, body: unknown) {
        calls.push({ op: "insert", table, q: "", body });
        return [{}];
      },
    };
    return { db: db as never, calls };
  }

  it("chalu link ho to wahi token लौटता है, naya insert nahi", async () => {
    const { createAgentShare } = await import("../src/agentShare");
    const future = new Date(Date.now() + 86_400_000).toISOString();
    const { db, calls } = fakeDb([{ token: "EXISTINGTOKEN1234567890", expires_at: future, revoked_at: null }]);
    const token = await createAgentShare(db, "u1", agent as never);
    expect(token).toBe("EXISTINGTOKEN1234567890");
    expect(calls.some((c) => c.op === "insert")).toBe(false);
    expect(calls.some((c) => c.op === "update" && c.q.includes("EXISTINGTOKEN1234567890"))).toBe(true);
  });

  it("koi chalu link nahi ho to naya banta hai aur purana (agar hai) band hota hai", async () => {
    const { createAgentShare } = await import("../src/agentShare");
    const { db, calls } = fakeDb([]);
    const token = await createAgentShare(db, "u1", agent as never);
    expect(token.length).toBeGreaterThanOrEqual(20);
    expect(calls.some((c) => c.op === "insert")).toBe(true);
  });

  it("expire ho chuka link ho to naya link banta hai", async () => {
    const { createAgentShare } = await import("../src/agentShare");
    const past = new Date(Date.now() - 1000).toISOString();
    const { db, calls } = fakeDb([{ token: "OLDTOKEN1234567890ABCDE", expires_at: past, revoked_at: null }]);
    const token = await createAgentShare(db, "u1", agent as never);
    expect(token).not.toBe("OLDTOKEN1234567890ABCDE");
    expect(calls.some((c) => c.op === "insert")).toBe(true);
  });
});
