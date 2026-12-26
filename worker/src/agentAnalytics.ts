// Owner ke liye agent ka hisaab: kitni chats, kitne alag log, pichle 14 din ka trend, aur recent chats ke title.
// User ki pehchaan (id, email) yahan se kabhi nahi jaati. Chat ka content bhi nahi.
import type { SupabaseClient } from "./supabase";

export interface AgentAnalytics {
  total_chats: number;
  unique_users: number;
  chats_last_14_days: { date: string; count: number }[];
  recent: { title: string; created_at: string }[];
}

const DAYS = 14;
const RECENT = 20;
const MAX_ROWS = 5000;

function dayKey(iso: string): string {
  return iso.slice(0, 10);
}

export function buildAgentAnalytics(
  rows: { user_id: string; title: string; created_at: string }[],
  now = new Date(),
): AgentAnalytics {
  const counts = new Map<string, number>();
  for (let i = DAYS - 1; i >= 0; i -= 1) {
    const d = new Date(now.getTime() - i * 86_400_000);
    counts.set(d.toISOString().slice(0, 10), 0);
  }
  const users = new Set<string>();
  for (const row of rows) {
    users.add(row.user_id);
    const key = dayKey(row.created_at);
    if (counts.has(key)) counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  return {
    total_chats: rows.length,
    unique_users: users.size,
    chats_last_14_days: [...counts.entries()].map(([date, count]) => ({ date, count })),
    recent: rows.slice(0, RECENT).map((r) => ({ title: r.title, created_at: r.created_at })),
  };
}

// Rows created_at ke hisaab se naye pehle aate hain (query mein order).
export async function agentAnalytics(db: SupabaseClient, agentId: string): Promise<AgentAnalytics> {
  const rows = await db.select<{ user_id: string; title: string; created_at: string }>(
    "conversations",
    `agent_id=eq.${agentId}&select=user_id,title,created_at&order=created_at.desc&limit=${MAX_ROWS}`,
  );
  return buildAgentAnalytics(rows);
}
