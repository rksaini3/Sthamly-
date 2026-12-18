import { describe, expect, it } from "vitest";
import { recordAudit } from "../src/org-audit";

describe("audit log", () => {
  it("insert fail ho to bhi throw nahi karta (kaam na ruke)", async () => {
    const db = { insert: async () => { throw new Error("db down"); } } as never;
    await expect(recordAudit(db, "o", "a", "cap_changed", "t", { monthly_cap_inr: 100 })).resolves.toBeUndefined();
  });
});
