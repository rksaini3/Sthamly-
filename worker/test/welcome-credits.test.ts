import { describe, expect, it } from "vitest";
import { ensureWallet, WELCOME_CREDITS } from "../src/credits";
import type { SupabaseClient } from "../src/supabase";

// Chhota fake database: wallet ek map mein, grant_plan_credits ref ke saath ek hi baar chalta hai (DB jaisa).
function fakeDb() {
  const wallets = new Map<string, { plan: number; topup: number }>();
  const refs = new Set<string>();
  const calls: Array<{ fn: string; args: Record<string, unknown> }> = [];
  const db = {
    async select(table: string, query: string) {
      if (table !== "credit_wallets") return [];
      const user = /user_id=eq\.([^&]+)/.exec(query)?.[1] ?? "";
      const w = wallets.get(user);
      return w ? [{ plan_balance: w.plan, topup_balance: w.topup }] : [];
    },
    async rpc(fn: string, args: Record<string, unknown>) {
      calls.push({ fn, args });
      if (fn === "grant_plan_credits") {
        const user = String(args.p_user);
        const ref = String(args.p_ref);
        if (!refs.has(ref)) {
          refs.add(ref);
          wallets.set(user, { plan: Number(args.p_amount), topup: wallets.get(user)?.topup ?? 0 });
        }
        return wallets.get(user)?.plan ?? 0;
      }
      return 0;
    },
  } as unknown as SupabaseClient;
  return { db, calls, wallets };
}

describe("welcome credits", () => {
  it("25 credits hain", () => {
    expect(WELCOME_CREDITS).toBe(25);
  });

  it("naye user ko ek baar welcome credits milte hain", async () => {
    const { db, calls, wallets } = fakeDb();
    await ensureWallet(db, "u1");
    await ensureWallet(db, "u1");
    expect(wallets.get("u1")?.plan).toBe(25);
    const grants = calls.filter((c) => c.fn === "grant_plan_credits");
    expect(grants).toHaveLength(1); // dusri baar wallet pehle se hai, to rpc nahi chalta
    expect(grants.every((g) => g.args.p_ref === "welcome:u1")).toBe(true);
  });
});
