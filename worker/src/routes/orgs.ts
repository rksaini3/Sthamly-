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
import {
  addMember,
  canManage,
  changeRole,
  isOrgRole,
  loadMembership,
  type OrgMemberRow,
  type SeatType,
} from "../orgs";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const SEAT_TYPES: readonly SeatType[] = ["standard", "pro"];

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
async function orgView(db: SupabaseClient, me: OrgMemberRow) {
  const org = await loadOrg(db, me.org_id);
  const members = await db.select<OrgMemberRow & { created_at: string }>(
    "org_members",
    `org_id=eq.${me.org_id}&select=user_id,role,seat_type,created_at&order=created_at.asc`,
  );
  return {
    org: { id: org.id, name: org.name, plan: org.plan, seat_quota: org.seat_quota, created_at: org.created_at },
    my_role: me.role,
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

  if (request.method === "GET" && url.pathname === "/api/org") {
    const me = await myMembership(db, user.id);
    if (!me) return json(200, { org: null });
    return json(200, await orgView(db, me));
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
    return json(200, await orgView(db, me));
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
    const me = await myMembership(db, user.id);
    if (!me) throw new ApiError("internal");
    return json(200, await orgView(db, me));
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
    } else {
      const leavingSelf = targetId === user.id;
      if (target.role === "owner") throw new ApiError("invalid_request", "Owner ko sangathan se nahi hataya ja sakta।");
      if (!leavingSelf && !canManage(actor.role, target.role)) {
        throw new ApiError("invalid_request", "इस सदस्य को आप नहीं हटा सकते।");
      }
      await db.delete("org_members", `org_id=eq.${actor.org_id}&user_id=eq.${targetId}`);
    }
    const me = await myMembership(db, user.id);
    if (!me) return json(200, { org: null });
    return json(200, await orgView(db, me));
  }

  return json(405, { error: { code: "method_not_allowed", message: "Ye method allowed nahi hai।" } });
}
