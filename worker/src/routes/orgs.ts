// Sthamly AI Worker: Team/Enterprise sangathan ke routes.
// GET /api/org: meri sangathan, meri bhoomika aur sadasya. POST /api/org {name}: sangathan banaye (owner).
// POST /api/org/members {user_id, role, seat_type}: sadasya jodna (owner/admin).
// GET /api/org/lookup?email=: email se sadasya ka user id (sirf owner/admin; exact email).
// PATCH /api/org/members/:userId {role}: bhoomika badalna. DELETE /api/org/members/:userId: sadasya hatana ya khud chhodna.
// Niyam orgs.ts mein hain; yahan sirf HTTP aur database ka kaam hai.
import type { Env } from "../env";
import { authenticate, type AuthUser } from "../auth";
import { createSupabase, type SupabaseClient } from "../supabase";
import { ApiError } from "../errors";
import { sha256Hex } from "../optimizer/keys";
import { orgMonthlyUsage } from "../org-usage";
import { parseCap } from "../spend-cap";
import { chunkText, MAX_FILES_PER_ORG, parseKnowledgeUpload } from "../knowledge";
import { listAudit, recordAudit } from "../org-audit";
import {
  addMember,
  canManage,
  changeRole,
  assertCanAssign,
  hasSeatRoom,
  isOrgRole,
  loadMembership,
  type OrgMemberRow,
  type OrgRole,
  type SeatType,
} from "../orgs";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const SEAT_TYPES: readonly SeatType[] = ["standard", "pro"];
const INVITE_DAYS = 7;
const INVITE_ROLES: readonly OrgRole[] = ["admin", "manager", "member"];

function targetIsSelf(targetId: string, userId: string): boolean {
  return targetId === userId;
}

// Invite ka token: 24 bytes ka random hex. Database mein sirf uska hash jaata hai.
function newInviteToken(): string {
  const bytes = new Uint8Array(24);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

interface OrgRow {
  id: string;
  name: string;
  plan: string;
  seat_quota: number;
  owner_user_id: string;
  created_at: string;
}

function json(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json; charset=utf-8" } });
}

// Login user ki sangathan sadasyata (ek user ek hi sangathan mein).
async function myMembership(db: SupabaseClient, userId: string): Promise<OrgMemberRow | null> {
  const rows = await db.select<OrgMemberRow>(
    "org_members",
    `user_id=eq.${userId}&select=org_id,user_id,role,seat_type`,
  );
  return rows[0] ?? null;
}

async function loadOrg(db: SupabaseClient, orgId: string): Promise<OrgRow> {
  const rows = await db.select<OrgRow>(
    "organizations",
    `id=eq.${orgId}&select=id,name,plan,seat_quota,owner_user_id,created_at`,
  );
  const org = rows[0];
  if (!org) throw new ApiError("invalid_request", "Sangathan nahi mila।");
  return org;
}

// Sangathan ka sadasya/bhoomika/seat ka khaka (sirf sangathan ke sadasya ko dikhta hai).
async function orgView(db: SupabaseClient, me: OrgMemberRow, userId: string) {
  const org = await loadOrg(db, me.org_id);
  const members = await db.select<OrgMemberRow & { created_at: string }>(
    "org_members",
    `org_id=eq.${me.org_id}&select=user_id,role,seat_type,created_at&order=created_at.asc`,
  );
  return {
    org: { id: org.id, name: org.name, plan: org.plan, seat_quota: org.seat_quota, created_at: org.created_at },
    my_role: me.role,
    my_user_id: userId,
    members: members.map((m) => ({ user_id: m.user_id, role: m.role, seat_type: m.seat_type, created_at: m.created_at })),
    seats_used: members.length,
  };
}

async function readJson(request: Request): Promise<Record<string, unknown>> {
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body || typeof body !== "object") throw new ApiError("invalid_request", "Request ka data galat hai।");
  return body;
}

function requireUuid(value: unknown): string {
  if (typeof value !== "string" || !UUID_RE.test(value)) throw new ApiError("invalid_request", "User id galat hai।");
  return value;
}

// Team ki Knowledge Files. Sab sadasya list dekh sakte hain; jodna aur hatana sirf owner/admin.
async function handleOrgKnowledge(request: Request, db: SupabaseClient, userId: string): Promise<Response> {
  const url = new URL(request.url);
  const me = await myMembership(db, userId);
  if (!me) throw new ApiError("invalid_request", "पहले किसी संगठन में जुड़ें।");
  const canWrite = me.role === "owner" || me.role === "admin";
  const deleteMatch = url.pathname.match(/^\/api\/org\/knowledge\/([^/]+)$/);

  if (request.method === "GET" && url.pathname === "/api/org/knowledge") {
    const files = await db.select<{ id: string; name: string; char_count: number; chunk_count: number; created_at: string }>(
      "org_knowledge_files",
      `org_id=eq.${me.org_id}&select=id,name,char_count,chunk_count,created_at&order=created_at.desc&limit=${MAX_FILES_PER_ORG}`,
    );
    return json(200, { files, can_manage: canWrite });
  }

  if (request.method === "POST" && url.pathname === "/api/org/knowledge") {
    if (!canWrite) throw new ApiError("invalid_request", "फ़ाइलें सिर्फ़ मालिक या एडमिन जोड़ सकते हैं।");
    const upload = parseKnowledgeUpload(await readJson(request));
    const existing = await db.select<{ id: string }>(
      "org_knowledge_files",
      `org_id=eq.${me.org_id}&select=id&limit=${MAX_FILES_PER_ORG}`,
    );
    if (existing.length >= MAX_FILES_PER_ORG) {
      throw new ApiError("invalid_request", `एक संगठन में ज़्यादा से ज़्यादा ${MAX_FILES_PER_ORG} फ़ाइलें हो सकती हैं।`);
    }
    const chunks = chunkText(upload.text);
    if (chunks.length === 0) throw new ApiError("invalid_request", "फ़ाइल में पढ़ने लायक text नहीं है।");

    const inserted = await db.insert<{ id: string }>("org_knowledge_files", {
      org_id: me.org_id,
      name: upload.name,
      char_count: upload.text.length,
      chunk_count: chunks.length,
      created_by: userId,
    });
    const file = inserted[0];
    if (!file) throw new ApiError("internal");
    try {
      await db.insert(
        "org_knowledge_chunks",
        chunks.map((content, i) => ({ file_id: file.id, org_id: me.org_id, chunk_index: i, content })),
      );
    } catch (err) {
      // Chunks adhure rahe to file bhi hata do, taaki adhoori file list mein na dikhe.
      await db.delete("org_knowledge_files", `id=eq.${file.id}`);
      throw err;
    }
    return json(201, { id: file.id, chunk_count: chunks.length });
  }

  if (request.method === "DELETE" && deleteMatch) {
    if (!canWrite) throw new ApiError("invalid_request", "फ़ाइलें सिर्फ़ मालिक या एडमिन हटा सकते हैं।");
    const id = requireUuid(deleteMatch[1]);
    await db.delete("org_knowledge_files", `id=eq.${id}&org_id=eq.${me.org_id}`);
    return json(200, { ok: true });
  }

  return json(405, { error: { code: "method_not_allowed", message: "Ye method allowed nahi hai।" } });
}

export async function handleOrgs(request: Request, env: Env): Promise<Response> {
  let user: AuthUser;
  try {
    user = await authenticate(request, env);
  } catch {
    return json(401, { error: { code: "unauthenticated", message: "Login zaroori hai।" } });
  }
  const db = createSupabase(env);
  const url = new URL(request.url);
  const memberMatch = url.pathname.match(/^\/api\/org\/members\/([^/]+)$/);
  const invitesMatch = url.pathname.match(/^\/api\/org\/invites\/([^/]+)$/);
  if (url.pathname === "/api/org/knowledge" || url.pathname.startsWith("/api/org/knowledge/")) {
    return handleOrgKnowledge(request, db, user.id);
  }

  if (request.method === "GET" && url.pathname === "/api/org") {
    const me = await myMembership(db, user.id);
    if (!me) return json(200, { org: null });
    return json(200, await orgView(db, me, user.id));
  }

  if (request.method === "POST" && url.pathname === "/api/org") {
    const body = await readJson(request);
    const name = typeof body.name === "string" ? body.name.trim() : "";
    if (name.length < 1 || name.length > 120) throw new ApiError("invalid_request", "Sangathan ka naam 1 se 120 akshar ka ho।");
    if (await myMembership(db, user.id)) throw new ApiError("invalid_request", "Aap pehle se ek sangathan mein hain।");
    // Seat quota 0: billing (seat ka bhugtan) jude bina quota nahi badhta.
    const created = await db.insert<OrgRow>("organizations", {
      name,
      owner_user_id: user.id,
      plan: "team",
      seat_quota: 0,
    });
    const org = created[0];
    if (!org) throw new ApiError("internal");
    try {
      await db.insert("org_members", { org_id: org.id, user_id: user.id, role: "owner", seat_type: "standard" });
    } catch (err) {
      // Owner ki sadasyata na bane to adhoori sangathan hata do.
      await db.delete("organizations", `id=eq.${org.id}`);
      throw err;
    }
    const me = await myMembership(db, user.id);
    if (!me) throw new ApiError("internal");
    return json(200, await orgView(db, me, user.id));
  }

  if (request.method === "GET" && url.pathname === "/api/org/lookup") {
    const actor = await myMembership(db, user.id);
    if (!actor || (actor.role !== "owner" && actor.role !== "admin")) {
      throw new ApiError("invalid_request", "सदस्य खोजने की इजाज़त सिर्फ़ मालिक या एडमिन को है।");
    }
    const email = (url.searchParams.get("email") ?? "").trim();
    if (email.length < 3 || email.length > 254 || !EMAIL_RE.test(email)) {
      throw new ApiError("invalid_request", "सही ईमेल लिखें।");
    }
    const foundId = await db.rpc<string | null>("find_user_id_by_email", { p_email: email });
    if (!foundId) throw new ApiError("invalid_request", "इस ईमेल से कोई यूज़र नहीं मिला।");
    const profile = await db.select<{ display_name: string | null }>(
      "profiles",
      `user_id=eq.${foundId}&select=display_name`,
    );
    return json(200, { user_id: foundId, display_name: profile[0]?.display_name ?? null });
  }

  if (request.method === "POST" && url.pathname === "/api/org/members") {
    const body = await readJson(request);
    const actor = await myMembership(db, user.id);
    if (!actor) throw new ApiError("invalid_request", "Aap kisi sangathan mein nahi hain।");
    const targetId = requireUuid(body.user_id);
    const role = isOrgRole(body.role) ? body.role : null;
    if (!role) throw new ApiError("invalid_request", "Bhoomika galat hai।");
    const seatType = (SEAT_TYPES as readonly string[]).includes(body.seat_type as string)
      ? (body.seat_type as SeatType)
      : "standard";
    const org = await loadOrg(db, actor.org_id);
    if (await loadMembership(db, actor.org_id, targetId)) {
      throw new ApiError("invalid_request", "Ye user pehle se sadasya hai।");
    }
    if (await myMembership(db, targetId)) {
      throw new ApiError("invalid_request", "Ye user kisi aur sangathan ka sadasya hai।");
    }
    await addMember(db, actor, actor.org_id, org.seat_quota, targetId, role, seatType);
    await recordAudit(db, actor.org_id, user.id, "member_added", targetId, { role, seat_type: seatType });
    const me = await myMembership(db, user.id);
    if (!me) throw new ApiError("internal");
    return json(200, await orgView(db, me, user.id));
  }

  // Audit log: sangathan mein kya badla (owner/admin).
  if (request.method === "GET" && url.pathname === "/api/org/audit") {
    const actor = await myMembership(db, user.id);
    if (!actor || (actor.role !== "owner" && actor.role !== "admin")) throw new ApiError("invalid_request", "इजाज़त नहीं है।");
    return json(200, { entries: await listAudit(db, actor.org_id) });
  }

  // Admin dashboard: sadasya ka is mahine ka usage (sirf owner/admin).
  if (request.method === "GET" && url.pathname === "/api/org/usage") {
    const actor = await myMembership(db, user.id);
    if (!actor || (actor.role !== "owner" && actor.role !== "admin")) throw new ApiError("invalid_request", "इजाज़त नहीं है।");
    const members = await db.select<{ user_id: string; monthly_cap_inr: number | null }>(
      "org_members",
      `org_id=eq.${actor.org_id}&select=user_id,monthly_cap_inr`,
    );
    const caps = Object.fromEntries(members.map((m) => [m.user_id, m.monthly_cap_inr === null ? null : Number(m.monthly_cap_inr)]));
    const rows = await orgMonthlyUsage(db, members.map((m) => m.user_id), new Date(), caps);
    return json(200, { usage: rows });
  }

  // Owner transfer: sirf maalik kisi sadasya ko maalik bana sakta hai; khud admin ban jaata hai.
  if (request.method === "POST" && url.pathname === "/api/org/owner") {
    const body = await readJson(request);
    const actor = await myMembership(db, user.id);
    if (!actor || actor.role !== "owner") throw new ApiError("invalid_request", "सिर्फ़ मालिक मालिकाना हक़ बदल सकता है।");
    const targetId = requireUuid(body.user_id);
    if (targetIsSelf(targetId, user.id)) throw new ApiError("invalid_request", "आप पहले से मालिक हैं।");
    const target = await loadMembership(db, actor.org_id, targetId);
    if (!target) throw new ApiError("invalid_request", "यह सदस्य संगठन में नहीं है।");
    await db.update("org_members", `org_id=eq.${actor.org_id}&user_id=eq.${targetId}`, { role: "owner" });
    await db.update("org_members", `org_id=eq.${actor.org_id}&user_id=eq.${user.id}`, { role: "admin" });
    await db.update("organizations", `id=eq.${actor.org_id}`, { owner_user_id: targetId });
    await recordAudit(db, actor.org_id, user.id, "owner_transferred", targetId);
    const me = await myMembership(db, user.id);
    if (!me) throw new ApiError("internal");
    return json(200, await orgView(db, me, user.id));
  }

  // Invite link: owner/admin banate hain. Accept wale ko sangathan mein judna hai (seat ki jagah ho to).
  if (url.pathname === "/api/org/invites" && request.method === "GET") {
    const actor = await myMembership(db, user.id);
    if (!actor || (actor.role !== "owner" && actor.role !== "admin")) throw new ApiError("invalid_request", "इजाज़त नहीं है।");
    const now = new Date().toISOString();
    const rows = await db.select<{ id: string; role: string; seat_type: string; expires_at: string; created_at: string }>(
      "org_invites",
      `org_id=eq.${actor.org_id}&accepted_at=is.null&expires_at=gt.${encodeURIComponent(now)}&select=id,role,seat_type,expires_at,created_at&order=created_at.desc`,
    );
    return json(200, { invites: rows });
  }

  if (request.method === "POST" && url.pathname === "/api/org/invites") {
    const body = await readJson(request);
    const actor = await myMembership(db, user.id);
    if (!actor || (actor.role !== "owner" && actor.role !== "admin")) throw new ApiError("invalid_request", "इजाज़त नहीं है।");
    const role = isOrgRole(body.role) ? body.role : null;
    if (!role || !INVITE_ROLES.includes(role)) throw new ApiError("invalid_request", "भूमिका galat hai।");
    assertCanAssign(actor.role, role);
    const seatType = (SEAT_TYPES as readonly string[]).includes(body.seat_type as string) ? (body.seat_type as SeatType) : "standard";
    const token = newInviteToken();
    const expires = new Date(Date.now() + INVITE_DAYS * 24 * 60 * 60 * 1000).toISOString();
    await db.insert("org_invites", {
      org_id: actor.org_id,
      token_hash: await sha256Hex(token),
      role,
      seat_type: seatType,
      created_by: user.id,
      expires_at: expires,
    });
    await recordAudit(db, actor.org_id, user.id, "invite_created", null, { role, seat_type: seatType });
    // Token sirf ek baar: is jawab mein. Link frontend ke /join page par jaata hai.
    return json(200, { token, expires_at: expires, role, seat_type: seatType });
  }

  if (request.method === "DELETE" && invitesMatch) {
    const id = requireUuid(invitesMatch[1]);
    const actor = await myMembership(db, user.id);
    if (!actor || (actor.role !== "owner" && actor.role !== "admin")) throw new ApiError("invalid_request", "इजाज़त नहीं है।");
    await db.delete("org_invites", `id=eq.${id}&org_id=eq.${actor.org_id}`);
    await recordAudit(db, actor.org_id, user.id, "invite_deleted", null, { invite_id: id });
    const me = await myMembership(db, user.id);
    if (!me) return json(200, { org: null });
    return json(200, await orgView(db, me, user.id));
  }

  if (request.method === "POST" && url.pathname === "/api/org/invites/accept") {
    const body = await readJson(request);
    const token = typeof body.token === "string" ? body.token.trim() : "";
    if (token.length < 16) throw new ApiError("invalid_request", "Link galat hai।");
    if (await myMembership(db, user.id)) throw new ApiError("invalid_request", "आप पहले से एक संगठन में हैं।");
    const rows = await db.select<{ id: string; org_id: string; role: OrgRole; seat_type: SeatType; expires_at: string; accepted_at: string | null }>(
      "org_invites",
      `token_hash=eq.${await sha256Hex(token)}&select=id,org_id,role,seat_type,expires_at,accepted_at`,
    );
    const invite = rows[0];
    if (!invite || invite.accepted_at !== null || new Date(invite.expires_at).getTime() <= Date.now()) {
      throw new ApiError("invalid_request", "यह link खत्म हो चुका है या पहले से इस्तेमाल हो चुका है।");
    }
    const org = await loadOrg(db, invite.org_id);
    const used = await db.select<{ user_id: string }>("org_members", `org_id=eq.${org.id}&select=user_id`);
    if (!hasSeatRoom(used.length, org.seat_quota)) throw new ApiError("invalid_request", "सीट की सीमा पूरी हो गई है।");
    await db.insert("org_members", { org_id: org.id, user_id: user.id, role: invite.role, seat_type: invite.seat_type });
    await recordAudit(db, org.id, user.id, "invite_accepted", user.id, { role: invite.role, seat_type: invite.seat_type });
    // Single-use: sirf wahi update jisme accepted_at abhi bhi null ho.
    await db.update("org_invites", `id=eq.${invite.id}&accepted_at=is.null`, {
      accepted_at: new Date().toISOString(),
      accepted_by: user.id,
    });
    const me = await myMembership(db, user.id);
    if (!me) throw new ApiError("internal");
    return json(200, await orgView(db, me, user.id));
  }

  // Sadasya ki mahine ki ₹ seema: owner/admin, bhoomika ke niyam ke saath (canManage).
  const capMatch = url.pathname.match(/^\/api\/org\/members\/([^/]+)\/cap$/);
  if (request.method === "POST" && capMatch) {
    const targetId = requireUuid(capMatch[1]);
    const body = await readJson(request);
    const cap = parseCap(body.monthly_cap_inr ?? null);
    const actor = await myMembership(db, user.id);
    if (!actor || (actor.role !== "owner" && actor.role !== "admin")) throw new ApiError("invalid_request", "इजाज़त नहीं है।");
    const target = await loadMembership(db, actor.org_id, targetId);
    if (!target) throw new ApiError("invalid_request", "Sadasya nahi mila।");
    if (!canManage(actor.role, target.role)) throw new ApiError("invalid_request", "इस सदस्य की सीमा आप नहीं बदल सकते।");
    await db.update("org_members", `org_id=eq.${actor.org_id}&user_id=eq.${targetId}`, { monthly_cap_inr: cap });
    await recordAudit(db, actor.org_id, user.id, "cap_changed", targetId, { monthly_cap_inr: cap });
    const me = await myMembership(db, user.id);
    if (!me) return json(200, { org: null });
    return json(200, await orgView(db, me, user.id));
  }

  if ((request.method === "PATCH" || request.method === "DELETE") && memberMatch) {
    const targetId = requireUuid(memberMatch[1]);
    const actor = await myMembership(db, user.id);
    if (!actor) throw new ApiError("invalid_request", "Aap kisi sangathan mein nahi hain।");
    const target = await loadMembership(db, actor.org_id, targetId);
    if (!target) throw new ApiError("invalid_request", "Sadasya nahi mila।");

    if (request.method === "PATCH") {
      const body = await readJson(request);
      const newRole = isOrgRole(body.role) ? body.role : null;
      if (!newRole) throw new ApiError("invalid_request", "Bhoomika galat hai।");
      if (target.role === "owner") throw new ApiError("invalid_request", "Owner ki bhoomika nahi badalti।");
      await changeRole(db, actor, actor.org_id, targetId, target.role, newRole);
      await recordAudit(db, actor.org_id, user.id, "member_role_changed", targetId, { from: target.role, to: newRole });
    } else {
      const leavingSelf = targetId === user.id;
      if (target.role === "owner") {
        throw new ApiError("invalid_request", targetIsSelf(targetId, user.id) ? "पहले किसी और को मालिक बनाएँ, तभी आप संगठन छोड़ सकते हैं।" : "Owner ko sangathan se nahi hataya ja sakta।");
      }
      if (!leavingSelf && !canManage(actor.role, target.role)) {
        throw new ApiError("invalid_request", "इस सदस्य को आप नहीं हटा सकते।");
      }
      await db.delete("org_members", `org_id=eq.${actor.org_id}&user_id=eq.${targetId}`);
      await recordAudit(db, actor.org_id, user.id, leavingSelf ? "member_left" : "member_removed", targetId, { role: target.role });
    }
    const me = await myMembership(db, user.id);
    if (!me) return json(200, { org: null });
    return json(200, await orgView(db, me, user.id));
  }

  return json(405, { error: { code: "method_not_allowed", message: "Ye method allowed nahi hai।" } });
}
