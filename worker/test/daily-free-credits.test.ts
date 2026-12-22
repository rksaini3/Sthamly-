import { describe, expect, it } from "vitest";
import { DAILY_FREE_CREDITS, grantDailyFree, istDay } from "../src/credits";
import type { SupabaseClient } from "../src/supabase";

// Fake DB: grant_plan_credits ref ke saath ek hi baar chalta hai aur balance mein jodta hai (asli jaisa).
function fakeDb(plan: number | null) {
  let balance = plan;
  const refs = new Set<string>();
  const db = {
    async select() {
      return balance === null ? [] : [{ plan_balance: balance, topup_balance: 0 }];
    },
    async rpc(_fn: string, args: Record<string, unknown>) {
      const ref = String(args.p_ref);
      if (!refs.has(ref)) {
        refs.add(ref);
        balance = (balance ?? 0) + Number(args.p_amount);
      }
      return balance;
    },
  } as unknown as SupabaseClient;
  return { db, get: () => balance, spend: (n: number) => { balance = (balance ?? 0) - n; } };
}

describe("daily free credits", () => {
  const day1 = new Date("2026-12-20T10:00:00Z");
  const day2 = new Date("2026-12-21T10:00:00Z");

  it("khaali balance par roz ke credits milte hain", async () => {
    const f = fakeDb(0);
    await grantDailyFree(f.db, "u1", day1);
    expect(f.get()).toBe(DAILY_FREE_CREDITS);
  });

  it("din mein ek hi baar milte hain", async () => {
    const f = fakeDb(0);
    await grantDailyFree(f.db, "u1", day1);
    f.spend(DAILY_FREE_CREDITS);
    await grantDailyFree(f.db, "u1", day1);
    expect(f.get()).toBe(0);
    await grantDailyFree(f.db, "u1", day2);
    expect(f.get()).toBe(DAILY_FREE_CREDITS);
  });

  it("jama nahi hote: balance zyada ho to kuch nahi", async () => {
    const f = fakeDb(DAILY_FREE_CREDITS + 5);
    await grantDailyFree(f.db, "u1", day1);
    expect(f.get()).toBe(DAILY_FREE_CREDITS + 5);
  });

  it("aadhe bache hon to sirf kami poori hoti hai", async () => {
    const f = fakeDb(4);
    await grantDailyFree(f.db, "u1", day1);
    expect(f.get()).toBe(DAILY_FREE_CREDITS);
  });

  it("wallet na ho to kuch nahi (welcome credits alag se)", async () => {
    const f = fakeDb(null);
    await grantDailyFree(f.db, "u1", day1);
    expect(f.get()).toBeNull();
  });

  it("din IST se badalta hai", () => {
    expect(istDay(new Date("2026-12-20T18:00:00Z"))).toBe("2026-12-20");
    expect(istDay(new Date("2026-12-20T19:00:00Z"))).toBe("2026-12-21");
  });
});
