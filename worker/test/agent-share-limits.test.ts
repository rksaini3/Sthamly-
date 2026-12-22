// Agent share ki spam-seema: roz 20 naye link, aur ek link par ek minute mein 30 join.
import { describe, expect, it } from "vitest";
import { createAgentShare, MAX_NEW_SHARE_LINKS_PER_DAY } from "../src/agentShare";

const agent = {
  id: "11111111-1111-4111-8111-111111111111",
  name: "दुकान सहायक",
  instructions: "दुकान के ग्राहकों से विनम्र रहो।",
  tools: {},
  language: "hi",
  starters: [],
} as never;

// select ke do sawal hote hain: pehla chalu link, dusra aaj ke link. Dono ko yahan alag se nakli jawab dete hain.
function dbWithSelects(liveLinks: unknown[], todayRows: unknown[]) {
  const inserts: unknown[] = [];
  const client = {
    async select(table: string, query: string) {
      if (table !== "agent_shares") return [];
      return query.includes("created_at=gte") ? todayRows : liveLinks;
    },
    async update() {
      return [];
    },
    async insert(_t: string, row: unknown) {
      inserts.push(row);
      return [];
    },
  };
  return { client, inserts };
}

describe("createAgentShare ki roz ki seema", () => {
  it("seema tak naya link banta hai", async () => {
    const todayRows = Array.from({ length: MAX_NEW_SHARE_LINKS_PER_DAY - 1 }, (_, i) => ({ id: String(i) }));
    const { client, inserts } = dbWithSelects([], todayRows);
    await createAgentShare(client as never, "ravi", agent);
    expect(inserts).toHaveLength(1);
  });

  it("seema par naya link nahi banta", async () => {
    const todayRows = Array.from({ length: MAX_NEW_SHARE_LINKS_PER_DAY }, (_, i) => ({ id: String(i) }));
    const { client, inserts } = dbWithSelects([], todayRows);
    await expect(createAgentShare(client as never, "ravi", agent)).rejects.toMatchObject({ code: "rate_limited" });
    expect(inserts).toHaveLength(0);
  });

  it("chalu link ka snapshot badalna seema mein nahi ginta", async () => {
    const future = new Date(Date.now() + 86_400_000).toISOString();
    const todayRows = Array.from({ length: MAX_NEW_SHARE_LINKS_PER_DAY }, (_, i) => ({ id: String(i) }));
    const { client, inserts } = dbWithSelects([{ token: "LIVETOKEN1234567890ABC", expires_at: future }], todayRows);
    const token = await createAgentShare(client as never, "ravi", agent);
    expect(token).toBe("LIVETOKEN1234567890ABC");
    expect(inserts).toHaveLength(0);
  });
});

