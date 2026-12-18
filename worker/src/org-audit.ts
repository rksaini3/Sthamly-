// Sthamly AI worker: sangathan ka audit log. Kisne kab seema, bhoomika, sadasya ya invite badla.
// Likhne mein galti ho to bhi main kaam nahi rukta (log hota hai); padhne ke liye owner/admin.

import type { SupabaseClient } from "./supabase";

export type AuditAction =
  | "member_added"
  | "member_role_changed"
  | "member_removed"
  | "member_left"
  | "owner_transferred"
  | "cap_changed"
  | "invite_created"
  | "invite_deleted"
  | "invite_accepted";

export async function recordAudit(
  db: SupabaseClient,
  orgId: string,
  actorId: string,
  action: AuditAction,
  targetId: string | null,
  detail: Record<string, unknown> = {},
): Promise<void> {
  try {
    await db.insert("org_audit", {
      org_id: orgId,
      actor_user_id: actorId,
      action,
      target_user_id: targetId,
      detail,
    });
  } catch (err) {
    console.error(JSON.stringify({ event: "org_audit_failed", action, message: err instanceof Error ? err.message.slice(0, 120) : "" }));
  }
}

export interface AuditRow {
  action: string;
  actor_user_id: string | null;
  target_user_id: string | null;
  detail: Record<string, unknown>;
  created_at: string;
}

export function listAudit(db: SupabaseClient, orgId: string): Promise<AuditRow[]> {
  return db.select<AuditRow>(
    "org_audit",
    `org_id=eq.${orgId}&select=action,actor_user_id,target_user_id,detail,created_at&order=created_at.desc&limit=100`,
  );
}
