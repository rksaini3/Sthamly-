// Sthamly AI Worker — Team/Enterprise sangathan (DRAFT, route abhi nahi jude). Schema: supabase/migrations/0034_organizations_draft.sql.
// Bhoomika ke niyam yahin tay hote hain: owner sab kar sakta hai; admin member aur manager badalta hai, owner ko nahi chhoota;
// manager aur member sangathan nahi badal sakte. Seat ki ginti quota se zyada nahi ho sakti.

import type { SupabaseClient } from "./supabase";
import { ApiError } from "./errors";

export type OrgRole = "owner" | "admin" | "manager" | "member";
export type SeatType = "standard" | "pro";

export const ORG_ROLES: readonly OrgRole[] = ["owner", "admin", "manager", "member"];

const RANK: Record<OrgRole, number> = { owner: 4, admin: 3, manager: 2, member: 1 };

// Kya actor (bhoomika) target ki bhoomika badal sakta hai ya hata sakta hai?
export function canManage(actor: OrgRole, target: OrgRole): boolean {
  if (actor === "owner") return true;
  if (actor === "admin") return target !== "owner" && target !== "admin";
  return false;
}

// Admin kisi ko owner ya admin nahi bana sakta; owner ko koi aur kaam nahi.
export function canAssign(actor: OrgRole, newRole: OrgRole): boolean {
  if (actor === "owner") return true;
  if (actor === "admin") return newRole === "manager" || newRole === "member";
  return false;
}

// Sadasya badhane se pehle seat ki jagah hai ya nahi.
export function hasSeatRoom(used: number, quota: number): boolean {
  return used < quota;
}

export function isOrgRole(value: unknown): value is OrgRole {
  return typeof value === "string" && (ORG_ROLES as readonly string[]).includes(value);
}

export function assertCanManage(actor: OrgRole, target: OrgRole): void {
  if (!canManage(actor, target)) throw new ApiError("invalid_request", "इस सदस्य की भूमिका आप नहीं बदल सकते।");
}

export function assertCanAssign(actor: OrgRole, newRole: OrgRole): void {
  if (!canAssign(actor, newRole)) throw new ApiError("invalid_request", "यह भूमिका आप नहीं दे सकते।");
}

export interface OrgMemberRow {
  org_id: string;
  user_id: string;
  role: OrgRole;
  seat_type: SeatType;
}

// Sangathan ke sadasya, aur actor ki apni bhoomika (nahi ho to null).
export async function loadMembership(
  db: SupabaseClient,
  orgId: string,
  userId: string,
): Promise<OrgMemberRow | null> {
  const rows = await db.select<OrgMemberRow>(
    "org_members",
    `org_id=eq.${orgId}&user_id=eq.${userId}&select=org_id,user_id,role,seat_type`,
  );
  return rows[0] ?? null;
}

// Naya sadasya jodna: seat quota dekhkar, bhoomika ki jaanch ke saath.
export async function addMember(
  db: SupabaseClient,
  actor: OrgMemberRow,
  orgId: string,
  quota: number,
  userId: string,
  role: OrgRole,
  seatType: SeatType,
): Promise<void> {
  assertCanAssign(actor.role, role);
  const used = await db.select<{ user_id: string }>("org_members", `org_id=eq.${orgId}&select=user_id`);
  if (!hasSeatRoom(used.length, quota)) throw new ApiError("invalid_request", "सीट की सीमा पूरी हो गई है।");
  await db.insert("org_members", { org_id: orgId, user_id: userId, role, seat_type: seatType });
}

// Bhoomika badalna: target ke hisaab se niyam.
export async function changeRole(
  db: SupabaseClient,
  actor: OrgMemberRow,
  orgId: string,
  targetUserId: string,
  current: OrgRole,
  newRole: OrgRole,
): Promise<void> {
  assertCanManage(actor.role, current);
  assertCanAssign(actor.role, newRole);
  await db.update("org_members", `org_id=eq.${orgId}&user_id=eq.${targetUserId}`, { role: newRole });
}
