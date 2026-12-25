import { describe, expect, it } from "vitest";
import { isLiveShareUsable, loadLiveAgentForUser } from "./agentShare";

const AGENT = "11111111-1111-4111-8111-111111111111";
const SHARE = "22222222-2222-4222-8222-222222222222";
const FUTURE = new Date(Date.now() + 86_400_000).toISOString();
const PAST = new Date(Date.now() - 86_400_000).toISOString();

describe("isLiveShareUsable", () => {
  it("chalu link usable hai", () => {
    expect(isLiveShareUsable({ revoked_at: null, expires_at: FUTURE })).toBe(true);
  });
  it("band (revoked) ya expire link usable nahi", () => {
    expect(isLiveShareUsable({ revoked_at: PAST, expires_at: FUTURE })).toBe(false);
    expect(isLiveShareUsable({ revoked_at: null, expires_at: PAST })).toBe(false);
  });
});

// Chhota nakli DB: table ke hisaab se data. Query string ka parse nahi karta, isliye har table ek hi jawab deta hai.
function fakeDb(tables: Record<string, unknown[]>) {
  return {
    select: async (table: string) => tables[table] ?? [],
  } as unknown as Parameters<typeof loadLiveAgentForUser>[0];
}

describe("loadLiveAgentForUser", () => {
  const owner = { id: AGENT, name: "गणित गुरु", instructions: "निर्देश" };

  it("member ko owner ka agent milta hai", async () => {
    const db = fakeDb({
      agent_shares: [{ id: SHARE, expires_at: FUTURE, revoked_at: null }],
      agent_share_members: [{ share_id: SHARE }],
      custom_agents: [owner],
    });
    expect(await loadLiveAgentForUser(db, "u1", AGENT)).toEqual(owner);
  });

  it("member na ho to null", async () => {
    const db = fakeDb({
      agent_shares: [{ id: SHARE, expires_at: FUTURE, revoked_at: null }],
      agent_share_members: [],
      custom_agents: [owner],
    });
    expect(await loadLiveAgentForUser(db, "u1", AGENT)).toBeNull();
  });

  it("band link par access nahi, member hone ke baavjood", async () => {
    const db = fakeDb({
      agent_shares: [{ id: SHARE, expires_at: FUTURE, revoked_at: PAST }],
      agent_share_members: [{ share_id: SHARE }],
      custom_agents: [owner],
    });
    expect(await loadLiveAgentForUser(db, "u1", AGENT)).toBeNull();
  });

  it("galat id par null, DB ko chhue bina", async () => {
    expect(await loadLiveAgentForUser(fakeDb({}), "u1", "not-a-uuid")).toBeNull();
  });
});
