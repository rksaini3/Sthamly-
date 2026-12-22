// Agent share ka pehli-baar trial: apna link khud khole to nahi, pehle mil chuka ho to nahi, warna 3.
import { describe, expect, it } from "vitest";
import { AGENT_SHARE_TRIAL_CREDITS, grantAgentShareTrial } from "../src/agentShare";

function fakeDb(opts: { priorEvent?: boolean; rpcFails?: boolean }) {
  const rpcs: Array<{ fn: string; args: Record<string, unknown> }> = [];
  const db = {
    async select(table: string, query: string) {
      if (table === "credit_events" && opts.priorEvent) return [{ id: "e1" }];
      void query;
      return [];
    },
    async rpc(fn: string, args: Record<string, unknown>) {
      if (opts.rpcFails) throw new Error("boom");
      rpcs.push({ fn, args });
      return 0;
    },
  };
  return { db: db as never, rpcs };
}

describe("grantAgentShareTrial", () => {
  it("naye dost ko trial milta hai", async () => {
    const { db, rpcs } = fakeDb({});
    const n = await grantAgentShareTrial(db, "friend", "owner");
    expect(n).toBe(AGENT_SHARE_TRIAL_CREDITS);
    expect(rpcs[0]?.args).toMatchObject({ p_user: "friend", p_amount: 3, p_ref: "agent_share_trial:friend" });
  });

  it("apna hi link khole to trial nahi", async () => {
    const { db, rpcs } = fakeDb({});
    expect(await grantAgentShareTrial(db, "ravi", "ravi")).toBe(0);
    expect(rpcs).toHaveLength(0);
  });

  it("pehle mil chuka ho to dobara nahi", async () => {
    const { db, rpcs } = fakeDb({ priorEvent: true });
    expect(await grantAgentShareTrial(db, "friend", "owner")).toBe(0);
    expect(rpcs).toHaveLength(0);
  });

  it("grant fail ho to accept rokta nahi, 0 lautata hai", async () => {
    const { db } = fakeDb({ rpcFails: true });
    expect(await grantAgentShareTrial(db, "friend", "owner")).toBe(0);
  });
});
