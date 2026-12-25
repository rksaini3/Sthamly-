// Sthamly AI web: Team/Enterprise sangathan ka client. Sab calls Worker /api/org par jaati hain.

import { API_BASE } from "../lib/apiBase";

export type OrgRole = "owner" | "admin" | "manager" | "member";
export type SeatType = "standard" | "pro";

export interface OrgInfo {
  id: string;
  name: string;
  plan: string;
  seat_quota: number;
  created_at: string;
}

export interface OrgMember {
  user_id: string;
  role: OrgRole;
  seat_type: SeatType;
  created_at: string;
}

export interface OrgState {
  org: OrgInfo | null;
  my_role?: OrgRole;
  my_user_id?: string;
  members?: OrgMember[];
  seats_used?: number;
}

export class OrgError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = "OrgError";
    this.status = status;
  }
}

const FALLBACK_MESSAGE = "कुछ गड़बड़ हो गई। कृपया दोबारा कोशिश करें।";

async function request<T>(token: string, method: "GET" | "POST" | "PATCH" | "DELETE", path: string, body?: unknown): Promise<T> {
  const headers: Record<string, string> = {
    Authorization: `Bearer ${token}`,
    Accept: "application/json",
  };
  if (body !== undefined) headers["Content-Type"] = "application/json";

  let res: Response;
  try {
    res = await fetch(`${API_BASE}/api/org${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new OrgError(0, "नेटवर्क की दिक्कत है। थोड़ी देर बाद कोशिश करें।");
  }

  if (!res.ok) {
    let message = FALLBACK_MESSAGE;
    try {
      const data: unknown = await res.json();
      const err = typeof data === "object" && data !== null ? (data as { error?: unknown }).error : undefined;
      const msg = typeof err === "object" && err !== null ? (err as { message?: unknown }).message : undefined;
      if (typeof msg === "string" && msg.length > 0) message = msg;
    } catch {
      // JSON nahi: fallback message
    }
    throw new OrgError(res.status, message);
  }
  return (await res.json()) as T;
}

export function getOrg(token: string): Promise<OrgState> {
  return request<OrgState>(token, "GET", "");
}

export function createOrg(token: string, name: string): Promise<OrgState> {
  return request<OrgState>(token, "POST", "", { name });
}

export function lookupOrgMemberByEmail(token: string, email: string): Promise<{ user_id: string; display_name: string | null }> {
  return request<{ user_id: string; display_name: string | null }>(token, "GET", `/lookup?email=${encodeURIComponent(email)}`);
}

export function addOrgMember(token: string, userId: string, role: OrgRole, seatType: SeatType): Promise<OrgState> {
  return request<OrgState>(token, "POST", "/members", { user_id: userId, role, seat_type: seatType });
}

export function changeOrgMemberRole(token: string, userId: string, role: OrgRole): Promise<OrgState> {
  return request<OrgState>(token, "PATCH", `/members/${userId}`, { role });
}

export function removeOrgMember(token: string, userId: string): Promise<OrgState> {
  return request<OrgState>(token, "DELETE", `/members/${userId}`);
}

export function transferOrgOwner(token: string, userId: string): Promise<OrgState> {
  return request<OrgState>(token, "POST", "/owner", { user_id: userId });
}

export interface OrgInvite {
  id: string;
  role: OrgRole;
  seat_type: SeatType;
  expires_at: string;
  created_at: string;
}

export interface CreatedInvite {
  token: string;
  expires_at: string;
  role: OrgRole;
  seat_type: SeatType;
}

export function listOrgInvites(token: string): Promise<{ invites: OrgInvite[] }> {
  return request<{ invites: OrgInvite[] }>(token, "GET", "/invites");
}

export function createOrgInvite(token: string, role: OrgRole, seatType: SeatType): Promise<CreatedInvite> {
  return request<CreatedInvite>(token, "POST", "/invites", { role, seat_type: seatType });
}

export function deleteOrgInvite(token: string, id: string): Promise<OrgState> {
  return request<OrgState>(token, "DELETE", `/invites/${id}`);
}

export function acceptOrgInvite(token: string, inviteToken: string): Promise<OrgState> {
  return request<OrgState>(token, "POST", "/invites/accept", { token: inviteToken });
}

export interface MemberUsage {
  user_id: string;
  credits_spent: number;
  ai_requests: number;
  est_cost_inr: number;
  api_calls: number;
  monthly_cap_inr: number | null;
  spend_inr: number;
}

export function setOrgMemberCap(token: string, userId: string, capInr: number | null): Promise<OrgState> {
  return request<OrgState>(token, "POST", `/members/${userId}/cap`, { monthly_cap_inr: capInr });
}

export function getOrgUsage(token: string): Promise<{ usage: MemberUsage[] }> {
  return request<{ usage: MemberUsage[] }>(token, "GET", "/usage");
}

export interface AuditEntry {
  action: string;
  actor_user_id: string | null;
  target_user_id: string | null;
  detail: Record<string, unknown>;
  created_at: string;
}

export function getOrgAudit(token: string): Promise<{ entries: AuditEntry[] }> {
  return request<{ entries: AuditEntry[] }>(token, "GET", "/audit");
}

// Team ki Knowledge Files (saajhi fileen). Sab sadasya list dekh sakte hain; jodna aur hatana owner/admin.
export interface KnowledgeFile {
  id: string;
  name: string;
  char_count: number;
  chunk_count: number;
  created_at: string;
}

export async function listKnowledgeFiles(token: string): Promise<{ files: KnowledgeFile[]; can_manage: boolean }> {
  return request(token, "GET", "/knowledge");
}

export async function addKnowledgeFile(token: string, name: string, text: string): Promise<{ id: string; chunk_count: number }> {
  return request(token, "POST", "/knowledge", { name, text });
}

export async function deleteKnowledgeFile(token: string, id: string): Promise<{ ok: boolean }> {
  return request(token, "DELETE", `/knowledge/${id}`);
}
