// Bina login shared agent: sirf public link chalta hai; live link par owner ke abhi ke nirdesh lagte hain.
import { describe, expect, it } from "vitest";
import { guestSharedAgent } from "../src/agentShare";

const TOKEN = "abcdefghijklmnopqrst1234";
const future = new Date(Date.now() + 86_400_000).toISOString();

function fakeDb(share: unknown | null, owner: unknown | null) {
  return {
    async select(table: string) {
      if (table === "agent_shares") return share ? [share] : [];
      if (table === "custom_agents") return owner ? [owner] : [];
      return [];
    },
  } as never;
}

const snapshot = { name: "दुकान सहायक", instructions: "पुराने निर्देश", tools: {}, language: "hi", starters: [] };

describe("guestSharedAgent", () => {
  it("copy link (snapshot) public hai to snapshot ke nirdesh milte hain", async () => {
    const db = fakeDb({ id: "s1", user_id: "u", agent_id: "a", snapshot, expires_at: future, revoked_at: null, accepted_count: 0, live: false, access: "public", password_hash: null }, null);
    const res = await guestSharedAgent(db, TOKEN);
    expect(res.name).toBe("दुकान सहायक");
    expect(res.instructions).toBe("पुराने निर्देश");
  });

  it("live public link par owner ke abhi ke nirdesh, snapshot ke nahi", async () => {
    const db = fakeDb(
      { id: "s2", user_id: "u", agent_id: "a", snapshot, expires_at: future, revoked_at: null, accepted_count: 0, live: true, access: "public", password_hash: null },
      { name: "दुकान सहायक", instructions: "नए निर्देश", language: "hi" },
    );
    const res = await guestSharedAgent(db, TOKEN);
    expect(res.instructions).toBe("नए निर्देश");
  });

  it("password wala link bina login nahi chalta", async () => {
    const db = fakeDb({ id: "s3", user_id: "u", agent_id: "a", snapshot, expires_at: future, revoked_at: null, accepted_count: 0, live: true, access: "password", password_hash: "x" }, null);
    await expect(guestSharedAgent(db, TOKEN)).rejects.toMatchObject({ code: "unauthenticated" });
  });

  it("private link bina login nahi chalta", async () => {
    const db = fakeDb({ id: "s4", user_id: "u", agent_id: "a", snapshot, expires_at: future, revoked_at: null, accepted_count: 0, live: true, access: "private", password_hash: null }, null);
    await expect(guestSharedAgent(db, TOKEN)).rejects.toMatchObject({ code: "unauthenticated" });
  });

  it("galat ya khatm link par error", async () => {
    await expect(guestSharedAgent(fakeDb(null, null), TOKEN)).rejects.toBeDefined();
  });
});
