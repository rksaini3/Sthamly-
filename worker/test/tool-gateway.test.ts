import { describe, expect, it, beforeEach } from "vitest";
import { clearRegistryCache, runTool, type RegistryRow } from "../src/tools/gateway";
import type { Env } from "../src/env";
import type { SupabaseClient } from "../src/supabase";

function fakeDb(rows: RegistryRow[], opts: { fail?: boolean } = {}) {
  const audits: Record<string, unknown>[] = [];
  const db = {
    async select(table: string) {
      if (opts.fail) throw new Error("db down");
      if (table !== "tool_registry") return [];
      return rows;
    },
    async insert(table: string, row: Record<string, unknown>) {
      if (table === "tool_audit_log") audits.push(row);
      return [];
    },
  } as unknown as SupabaseClient;
  return { db, audits };
}

function fakeEnv() {
  const kv = new Map<string, string>();
  const env = {
    STATE: {
      async get(k: string) { return kv.get(k) ?? null; },
      async put(k: string, v: string) { kv.set(k, v); },
    },
  } as unknown as Env;
  return { env, kv };
}

const base: RegistryRow = {
  name: "farm_mandi_prices",
  enabled: true,
  roles: ["farmer"],
  daily_cap_per_user: 2,
  needs_approval: false,
  cost_units: 1,
};

const handlers = { farm_mandi_prices: async () => ({ rows: [1] }) };
const call = { userId: "u1", role: "farmer", tool: "farm_mandi_prices", args: {} };

describe("tool gateway", () => {
  beforeEach(() => clearRegistryCache());

  it("registry mein tool, sahi rol aur cap ke andar: chalta hai aur audit 'ok' likhta hai", async () => {
    const { db, audits } = fakeDb([base]);
    const { env } = fakeEnv();
    const out = await runTool(call, { db, env, handlers });
    expect(out).toEqual({ ok: true, data: { rows: [1] } });
    expect(audits.at(-1)).toMatchObject({ outcome: "ok", tool: "farm_mandi_prices", role: "farmer" });
  });

  it("registry mein na ho to chalta nahi (unknown_tool)", async () => {
    const { db } = fakeDb([]);
    const { env } = fakeEnv();
    const out = await runTool(call, { db, env, handlers });
    expect(out).toMatchObject({ ok: false, outcome: "unknown_tool" });
  });

  it("enabled = false ho to band", async () => {
    const { db } = fakeDb([{ ...base, enabled: false }]);
    const { env } = fakeEnv();
    expect(await runTool(call, { db, env, handlers })).toMatchObject({ ok: false, outcome: "disabled" });
  });

  it("rol allowed na ho to forbidden_role", async () => {
    const { db } = fakeDb([base]);
    const { env } = fakeEnv();
    const out = await runTool({ ...call, role: "seller" }, { db, env, handlers });
    expect(out).toMatchObject({ ok: false, outcome: "forbidden_role" });
  });

  it("roz ki cap poori ho to daily_cap, aur cap tak ginti badhti hai", async () => {
    const { db } = fakeDb([base]);
    const { env } = fakeEnv();
    const now = new Date("2026-12-03T10:00:00Z");
    expect((await runTool(call, { db, env, handlers, now })).ok).toBe(true);
    expect((await runTool(call, { db, env, handlers, now })).ok).toBe(true);
    expect(await runTool(call, { db, env, handlers, now })).toMatchObject({ ok: false, outcome: "daily_cap" });
  });

  it("needs_approval true ho to bina user ki haan ke nahi chalta", async () => {
    const { db } = fakeDb([{ ...base, needs_approval: true }]);
    const { env } = fakeEnv();
    expect(await runTool(call, { db, env, handlers })).toMatchObject({ ok: false, outcome: "approval_required" });
  });

  it("handler fail ho to error, cap nahi badhti", async () => {
    const { db, audits } = fakeDb([base]);
    const { env, kv } = fakeEnv();
    const bad = { farm_mandi_prices: async () => { throw new Error("boom"); } };
    const out = await runTool(call, { db, env, handlers: bad });
    expect(out).toMatchObject({ ok: false, outcome: "error" });
    expect(audits.at(-1)).toMatchObject({ outcome: "error" });
    expect([...kv.keys()]).toEqual([]);
  });

  it("registry na padh paayein to sab band (surakshit default)", async () => {
    const { db } = fakeDb([base], { fail: true });
    const { env } = fakeEnv();
    expect(await runTool(call, { db, env, handlers })).toMatchObject({ ok: false, outcome: "disabled" });
  });
});
