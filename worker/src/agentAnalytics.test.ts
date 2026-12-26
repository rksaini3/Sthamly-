import { describe, expect, it } from "vitest";
import { buildAgentAnalytics } from "./agentAnalytics";

describe("buildAgentAnalytics", () => {
  const now = new Date("2026-12-26T10:00:00Z");
  it("kul chats, alag users aur aaj ka count", () => {
    const out = buildAgentAnalytics(
      [
        { user_id: "a", title: "नमस्ते", created_at: "2026-12-26T09:00:00Z" },
        { user_id: "a", title: "बिल", created_at: "2026-12-25T08:00:00Z" },
        { user_id: "b", title: "नोट्स", created_at: "2026-12-26T01:00:00Z" },
      ],
      now,
    );
    expect(out.total_chats).toBe(3);
    expect(out.unique_users).toBe(2);
    expect(out.chats_last_14_days).toHaveLength(14);
    expect(out.chats_last_14_days.at(-1)).toEqual({ date: "2026-12-26", count: 2 });
    expect(out.recent[0]?.title).toBe("नमस्ते");
  });
  it("khaali list par sab zero", () => {
    const out = buildAgentAnalytics([], now);
    expect(out.total_chats).toBe(0);
    expect(out.unique_users).toBe(0);
  });
});
