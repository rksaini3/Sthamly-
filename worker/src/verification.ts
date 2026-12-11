// Sthamly AI Worker: Expert verification (Phase 1).
// User ₹49 dekar AI ke jawab ko expert se check karwata hai. ₹35 expert ke wallet mein, ₹14 platform ke.
// Expert 2 ghante mein jawab de. Na de to Razorpay refund, cron (scheduled) se.
//
// Routes (sab /api/verification/...):
//   GET  experts?category=            approved experts (login zaroori nahi)
//   POST tickets                      ticket + ₹49 Razorpay order
//   GET  tickets/mine                 user ke tickets
//   POST tickets/:id/rate             user rating 1-5 (sirf answered, ek baar)
//   POST expert/register              expert banne ka form (phone login zaroori)
//   GET  expert/me                    expert ka profile, wallet, inbox
//   POST expert/tickets/:id/respond   verdict: correct | corrected, note
//   POST expert/payout                ₹500 ya zyada ho to payout request
//   GET  admin/experts?status=pending admin: pending experts
//   POST admin/experts/:id/approve    admin: expert approve
//   POST admin/payouts/:id/paid       admin: payout paid (wallet se ghatata hai)
//   POST admin/payouts/:id/reject     admin: payout reject
// Webhook (billing.ts) markTicketPaid() ko bulata hai. Cron refundExpiredTickets() ko.

import { authenticate, type AuthUser } from "./auth";
import type { Env } from "./env";
import { ApiError, toErrorResponse } from "./errors";
import { createSupabase, type SupabaseClient } from "./supabase";

export const TICKET_PAISE = 4900;
export const EXPERT_SHARE_PAISE = 3500;
export const PLATFORM_FEE_PAISE = 1400;
export const RESPONSE_WINDOW_MS = 2 * 60 * 60 * 1000;
export const MIN_PAYOUT_PAISE = 50000;

const CATEGORIES = ["legal", "finance", "education", "business"] as const;
export type ExpertCategory = (typeof CATEGORIES)[number];
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const RAZORPAY_API = "https://api.razorpay.com/v1";

interface ExpertRow {
  id: string;
  user_id: string;
  name: string;
  category: ExpertCategory;
  experience_years: number;
  bio: string;
  upi_id: string;
  is_approved: boolean;
  is_active: boolean;
  rating_sum: number;
  rating_count: number;
}

interface TicketRow {
  id: string;
  user_id: string;
  expert_id: string;
  question: string;
  ai_answer: string;
  amount_paise: number;
  status: string;
  verdict: string | null;
  expert_note: string | null;
  razorpay_payment_id: string | null;
  deadline_at: string;
  answered_at: string | null;
  user_rating: number | null;
  created_at: string;
}

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json; charset=utf-8" } });
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

async function readBody(request: Request): Promise<Record<string, unknown>> {
  try {
    const parsed: unknown = await request.json();
    if (isRecord(parsed)) return parsed;
  } catch {
    // Neeche galti.
  }
  throw new ApiError("invalid_request");
}

function str(value: unknown, min: number, max: number): string {
  if (typeof value !== "string") throw new ApiError("invalid_request");
  const clean = value.trim();
  if (clean.length < min || clean.length > max) throw new ApiError("invalid_request");
  return clean;
}

function uuid(value: unknown): string {
  if (typeof value !== "string" || !UUID_RE.test(value)) throw new ApiError("invalid_request");
  return value;
}

function category(value: unknown): ExpertCategory {
  if (typeof value !== "string" || !(CATEGORIES as readonly string[]).includes(value)) {
    throw new ApiError("invalid_request");
  }
  return value as ExpertCategory;
}

function requireAdmin(user: AuthUser, env: Env): void {
  const ids = (env.ADMIN_USER_IDS ?? "").split(",").map((s) => s.trim()).filter(Boolean);
  if (!ids.includes(user.id)) throw new ApiError("unauthenticated", "यह सिर्फ़ admin के लिए है।");
}

function requirePhone(user: AuthUser): void {
  if (!user.phone) throw new ApiError("invalid_request", "पहले अपना मोबाइल नंबर पक्का करें।");
}

async function myExpert(db: SupabaseClient, userId: string): Promise<ExpertRow | null> {
  const rows = await db.select<ExpertRow>("experts", `user_id=eq.${userId}&select=*&limit=1`);
  return rows[0] ?? null;
}

// Expert ka wallet: sab entries ka jod (paise). Aur jo payout maanga gaya par abhi bheja nahi, woh bhi ghataya jaata hai.
async function availableBalance(db: SupabaseClient, expertId: string): Promise<number> {
  const entries = await db.select<{ amount_paise: number }>(
    "expert_wallet_entries",
    `expert_id=eq.${expertId}&select=amount_paise`,
  );
  const open = await db.select<{ amount_paise: number }>(
    "expert_payouts",
    `expert_id=eq.${expertId}&status=eq.requested&select=amount_paise`,
  );
  const total = entries.reduce((sum, e) => sum + e.amount_paise, 0);
  const held = open.reduce((sum, p) => sum + p.amount_paise, 0);
  return total - held;
}

// ---------- Razorpay (order aur refund). Keys billing ke wahi hain. ----------
function razorpayAuth(env: Env): { keyId: string; header: string } {
  const keyId = env.RAZORPAY_KEY_ID;
  const keySecret = env.RAZORPAY_KEY_SECRET;
  if (!keyId || !keySecret) throw new ApiError("provider_unavailable");
  return { keyId, header: `Basic ${btoa(`${keyId}:${keySecret}`)}` };
}

async function razorpayCall<T>(env: Env, method: "POST", path: string, body: Record<string, unknown>): Promise<T> {
  const { header } = razorpayAuth(env);
  const res = await fetch(`${RAZORPAY_API}${path}`, {
    method,
    headers: { Authorization: header, "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    console.error(JSON.stringify({ event: "verification_razorpay_failed", path, status: res.status }));
    throw new ApiError("provider_unavailable");
  }
  return (await res.json()) as T;
}

// ---------- Ticket banana aur payment ----------

// GET experts?category=
async function listExperts(url: URL, db: SupabaseClient): Promise<Response> {
  const cat = url.searchParams.get("category");
  const filter = cat !== null && (CATEGORIES as readonly string[]).includes(cat) ? `&category=eq.${cat}` : "";
  const rows = await db.select<ExpertRow>(
    "experts",
    `is_approved=eq.true&is_active=eq.true${filter}&select=id,name,category,experience_years,bio,rating_sum,rating_count&order=created_at.asc&limit=50`,
  );
  return json({
    experts: rows.map((r) => ({
      id: r.id,
      name: r.name,
      category: r.category,
      experience_years: r.experience_years,
      bio: r.bio,
      rating: r.rating_count > 0 ? Math.round((r.rating_sum / r.rating_count) * 10) / 10 : null,
      rating_count: r.rating_count,
    })),
  });
}

// POST tickets: expert chuna, sawal aur AI jawab save, ₹49 ka order. Ticket tab tak 'awaiting_payment' rehta hai.
async function createTicket(request: Request, env: Env, user: AuthUser, db: SupabaseClient): Promise<Response> {
  const body = await readBody(request);
  const expertId = uuid(body.expert_id);
  const question = str(body.question, 1, 2000);
  const aiAnswer = str(body.ai_answer, 1, 8000);
  // DPDP: user saaf haan kahe tabhi chat ka sawal aur jawab expert ko jaayega.
  if (body.consent !== true) throw new ApiError("invalid_request", "expert ko sawal bhejne ki सहमति दें।");

  const experts = await db.select<ExpertRow>(
    "experts",
    `id=eq.${expertId}&is_approved=eq.true&is_active=eq.true&select=id&limit=1`,
  );
  if (experts.length === 0) throw new ApiError("invalid_request", "यह expert अभी उपलब्ध नहीं है।");

  // Deadline payment ke baad set hota hai. Abhi ke liye ek door ka samay, jo webhook badal dega.
  const placeholder = new Date(Date.now() + RESPONSE_WINDOW_MS).toISOString();
  const rows = await db.insert<{ id: string }>("verification_tickets", {
    user_id: user.id,
    expert_id: expertId,
    question,
    ai_answer: aiAnswer,
    amount_paise: TICKET_PAISE,
    expert_share_paise: EXPERT_SHARE_PAISE,
    platform_fee_paise: PLATFORM_FEE_PAISE,
    status: "awaiting_payment",
    deadline_at: placeholder,
    consent_at: new Date().toISOString(),
  });
  const ticketId = rows[0]?.id;
  if (!ticketId) throw new ApiError("internal");

  const keyId = env.RAZORPAY_KEY_ID ?? "";
  if (!keyId) throw new ApiError("provider_unavailable");
  const order = await razorpayCall<{ id?: unknown }>(env, "POST", "/orders", {
    amount: TICKET_PAISE,
    currency: "INR",
    receipt: `vf_${ticketId.slice(0, 30)}`,
    // kind: webhook isi se pehchanta hai ki ye booster nahi, verification hai.
    notes: { kind: "verification", ticket_id: ticketId, user_id: user.id, amount_paise: String(TICKET_PAISE) },
  });
  if (typeof order.id !== "string") throw new ApiError("provider_unavailable");

  await db.update("verification_tickets", `id=eq.${ticketId}`, { razorpay_order_id: order.id });
  return json({ ticket_id: ticketId, order_id: order.id, key_id: keyId, amount: TICKET_PAISE, currency: "INR" }, 201);
}

// Webhook (order.paid, kind=verification): ticket pending, 2 ghante ki ghadi shuru. Dobara aaye to kuch nahi badalta.
export async function markTicketPaid(env: Env, ticketId: string, paymentId: string, orderId: string): Promise<void> {
  const db = createSupabase(env);
  const deadline = new Date(Date.now() + RESPONSE_WINDOW_MS).toISOString();
  await db.update<TicketRow>(
    "verification_tickets",
    `id=eq.${ticketId}&status=eq.awaiting_payment&razorpay_order_id=eq.${orderId}`,
    { status: "pending", razorpay_payment_id: paymentId, deadline_at: deadline },
  );
}

// Cron: jin tickets ka 2 ghante nikal gaya aur jawab nahi aaya, unka paisa wapas.
export async function refundExpiredTickets(env: Env): Promise<number> {
  const db = createSupabase(env);
  const now = new Date().toISOString();
  const due = await db.select<TicketRow>(
    "verification_tickets",
    `status=eq.pending&deadline_at=lt.${now}&select=*&limit=50`,
  );
  let done = 0;
  for (const t of due) {
    if (!t.razorpay_payment_id) continue;
    try {
      await razorpayCall(env, "POST", `/payments/${t.razorpay_payment_id}/refund`, {
        amount: t.amount_paise,
        notes: { reason: "expert_no_response", ticket_id: t.id },
      });
      // Pehle status badlo: agli baar yeh ticket fir se nahi chuna jaayega.
      await db.update("verification_tickets", `id=eq.${t.id}&status=eq.pending`, { status: "refunded" });
      done += 1;
    } catch {
      console.error(JSON.stringify({ event: "verification_refund_failed", ticket_id: t.id }));
    }
  }
  return done;
}

// GET tickets/mine
async function myTickets(user: AuthUser, db: SupabaseClient): Promise<Response> {
  const tickets = await db.select<TicketRow>(
    "verification_tickets",
    `user_id=eq.${user.id}&select=id,expert_id,question,ai_answer,status,verdict,expert_note,deadline_at,answered_at,user_rating,created_at&order=created_at.desc&limit=50`,
  );
  const expertIds = [...new Set(tickets.map((t) => t.expert_id))];
  const experts = expertIds.length
    ? await db.select<{ id: string; name: string; rating_sum: number; rating_count: number }>(
        "experts",
        `id=in.(${expertIds.join(",")})&select=id,name,rating_sum,rating_count`,
      )
    : [];
  const byId = new Map(experts.map((e) => [e.id, e]));
  return json({
    tickets: tickets.map((t) => {
      const e = byId.get(t.expert_id);
      return {
        ...t,
        expert_id: undefined,
        expert: e ? { name: e.name, rating: e.rating_count > 0 ? Math.round((e.rating_sum / e.rating_count) * 10) / 10 : null } : null,
      };
    }),
  });
}

// POST tickets/:id/rate
async function rateTicket(request: Request, user: AuthUser, db: SupabaseClient, ticketId: string): Promise<Response> {
  const body = await readBody(request);
  const rating = body.rating;
  if (typeof rating !== "number" || !Number.isInteger(rating) || rating < 1 || rating > 5) {
    throw new ApiError("invalid_request");
  }
  const rows = await db.update<TicketRow>(
    "verification_tickets",
    `id=eq.${ticketId}&user_id=eq.${user.id}&status=eq.answered&user_rating=is.null`,
    { user_rating: rating },
  );
  if (rows.length === 0) throw new ApiError("invalid_request", "यह रेटिंग पहले ही दी जा चुकी है या जवाब अभी नहीं आया।");
  const t = rows[0];
  if (!t) throw new ApiError("invalid_request");
  const experts = await db.select<ExpertRow>("experts", `id=eq.${t.expert_id}&select=*&limit=1`);
  const e = experts[0];
  if (e) {
    await db.update("experts", `id=eq.${e.id}`, {
      rating_sum: e.rating_sum + rating,
      rating_count: e.rating_count + 1,
    });
  }
  return json({ ok: true });
}

// ---------- Expert ----------

// POST expert/register
async function registerExpert(request: Request, user: AuthUser, db: SupabaseClient): Promise<Response> {
  requirePhone(user);
  const body = await readBody(request);
  const name = str(body.name, 2, 80);
  const cat = category(body.category);
  const years = typeof body.experience_years === "number" ? Math.floor(body.experience_years) : NaN;
  if (!Number.isInteger(years) || years < 0 || years > 60) throw new ApiError("invalid_request");
  const bio = typeof body.bio === "string" ? body.bio.trim().slice(0, 400) : "";
  const upi = str(body.upi_id, 3, 80);

  const existing = await myExpert(db, user.id);
  if (existing) throw new ApiError("invalid_request", "आपका partner profile पहले से है।");

  await db.insert("experts", {
    user_id: user.id,
    name,
    category: cat,
    experience_years: years,
    bio,
    upi_id: upi,
    is_approved: false,
    is_active: true,
  });
  return json({ ok: true, status: "pending_approval" }, 201);
}

// GET expert/me
// Bharat ke din ki shuruaat (IST 00:00) ka UTC ISO. Dashboard ke "aaj" ke liye.
export function istDayStartIso(now: Date): string {
  const IST_OFFSET_MS = (5 * 60 + 30) * 60 * 1000;
  const ist = new Date(now.getTime() + IST_OFFSET_MS);
  const midnightUtcOfIstDay = Date.UTC(ist.getUTCFullYear(), ist.getUTCMonth(), ist.getUTCDate());
  return new Date(midnightUtcOfIstDay - IST_OFFSET_MS).toISOString();
}

async function expertMe(user: AuthUser, db: SupabaseClient): Promise<Response> {
  const e = await myExpert(db, user.id);
  if (!e) return json({ expert: null });
  const inbox = e.is_approved
    ? await db.select<TicketRow>(
        "verification_tickets",
        `expert_id=eq.${e.id}&status=eq.pending&select=id,question,ai_answer,deadline_at,created_at&order=deadline_at.asc&limit=50`,
      )
    : [];
  const payouts = await db.select<{ id: string; amount_paise: number; status: string; requested_at: string }>(
    "expert_payouts",
    `expert_id=eq.${e.id}&select=id,amount_paise,status,requested_at&order=requested_at.desc&limit=20`,
  );
  // Dashboard ke numbers: kitne jawab diye, aaj kitne, aur wallet mein kul kitna aaya.
  const answered = e.is_approved
    ? await db.select<{ answered_at: string | null }>(
        "verification_tickets",
        `expert_id=eq.${e.id}&status=eq.answered&select=answered_at&limit=5000`,
      )
    : [];
  const todayStart = istDayStartIso(new Date());
  const earnedRows = e.is_approved
    ? await db.select<{ amount_paise: number }>(
        "expert_wallet_entries",
        `expert_id=eq.${e.id}&kind=eq.ticket_credit&select=amount_paise&limit=5000`,
      )
    : [];
  const stats = {
    answered_total: answered.length,
    answered_today: answered.filter((r) => r.answered_at !== null && r.answered_at >= todayStart).length,
    earned_total_paise: earnedRows.reduce((sum, r) => sum + r.amount_paise, 0),
  };

  return json({
    stats,
    expert: {
      id: e.id,
      name: e.name,
      category: e.category,
      experience_years: e.experience_years,
      bio: e.bio,
      upi_id: e.upi_id,
      is_approved: e.is_approved,
      is_active: e.is_active,
      rating: e.rating_count > 0 ? Math.round((e.rating_sum / e.rating_count) * 10) / 10 : null,
      rating_count: e.rating_count,
    },
    balance_paise: e.is_approved ? await availableBalance(db, e.id) : 0,
    inbox,
    payouts,
  });
}

// POST expert/tickets/:id/respond
async function respondTicket(request: Request, user: AuthUser, db: SupabaseClient, ticketId: string): Promise<Response> {
  const e = await myExpert(db, user.id);
  if (!e || !e.is_approved) throw new ApiError("unauthenticated", "आप अभी approved expert नहीं हैं।");
  const body = await readBody(request);
  const verdict = body.verdict;
  if (verdict !== "correct" && verdict !== "corrected") throw new ApiError("invalid_request");
  const note = typeof body.note === "string" ? body.note.trim().slice(0, 1000) : "";
  if (verdict === "corrected" && note.length < 5) throw new ApiError("invalid_request", "सुधार लिखें।");

  const nowIso = new Date().toISOString();
  // Sirf apna, sirf pending, aur ghadi ke andar.
  const rows = await db.update<TicketRow>(
    "verification_tickets",
    `id=eq.${ticketId}&expert_id=eq.${e.id}&status=eq.pending&deadline_at=gt.${nowIso}`,
    { status: "answered", verdict, expert_note: note.length > 0 ? note : null, answered_at: nowIso },
  );
  if (rows.length === 0) throw new ApiError("invalid_request", "यह टिकट अब उपलब्ध नहीं है (समय निकल गया या पहले ही जवाब दिया जा चुका है)।");

  // Wallet mein ₹35: ticket_id par unique, isliye dobara jawab dene par double credit nahi.
  await db.insert(
    "expert_wallet_entries",
    { expert_id: e.id, ticket_id: ticketId, kind: "ticket_credit", amount_paise: EXPERT_SHARE_PAISE },
    { onConflict: "ticket_id", conflict: "ignore" },
  );
  return json({ ok: true });
}

// POST expert/payout
async function requestPayout(user: AuthUser, db: SupabaseClient): Promise<Response> {
  const e = await myExpert(db, user.id);
  if (!e || !e.is_approved) throw new ApiError("unauthenticated", "आप अभी approved expert नहीं हैं।");
  const available = await availableBalance(db, e.id);
  if (available < MIN_PAYOUT_PAISE) {
    throw new ApiError("invalid_request", "payout ke liye kam se kam ₹500 chahiye।");
  }
  await db.insert("expert_payouts", { expert_id: e.id, amount_paise: available, upi_id: e.upi_id, status: "requested" });
  return json({ ok: true, amount_paise: available }, 201);
}

// ---------- Certificate (private bucket) ----------

const CERT_TYPES: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "application/pdf": "pdf" };
const CERT_MAX_BYTES = 5 * 1024 * 1024;
const CERT_BUCKET = "expert-certs";

async function storage(env: Env, path: string, init: { method: string; body: BodyInit; contentType: string; upsert?: boolean }): Promise<Response> {
  const base = env.SUPABASE_URL.replace(/\/+$/, "");
  const headers: Record<string, string> = {
    apikey: env.SUPABASE_SERVICE_ROLE_KEY,
    Authorization: `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}`,
    "Content-Type": init.contentType,
  };
  if (init.upsert) headers["x-upsert"] = "true";
  return fetch(`${base}/storage/v1${path}`, { method: init.method, headers, body: init.body });
}

async function uploadCertificate(request: Request, env: Env, user: AuthUser, db: SupabaseClient): Promise<Response> {
  requirePhone(user);
  const expert = await myExpert(db, user.id);
  if (!expert) throw new ApiError("invalid_request", "पहले partner profile बनाएँ।");
  const type = ((request.headers.get("content-type") ?? "").split(";")[0] ?? "").trim().toLowerCase();
  const ext = CERT_TYPES[type];
  if (!ext) throw new ApiError("invalid_request", "सिर्फ़ JPG, PNG या PDF।");
  const bytes = await request.arrayBuffer();
  if (bytes.byteLength === 0 || bytes.byteLength > CERT_MAX_BYTES) {
    throw new ApiError("invalid_request", "फ़ाइल 5 MB से छोटी होनी चाहिए।");
  }
  const path = `${user.id}/certificate.${ext}`;
  const res = await storage(env, `/object/${CERT_BUCKET}/${path}`, { method: "POST", body: bytes, contentType: type, upsert: true });
  if (!res.ok) throw new ApiError("provider_unavailable");
  await db.update("experts", `id=eq.${expert.id}`, { certificate_path: path });
  return json({ ok: true }, 201);
}

// Admin ko 5 minute ka signed link: bucket private hai, public URL kabhi nahi banta.
async function adminCertificateLink(env: Env, db: SupabaseClient, expertId: string): Promise<Response> {
  const rows = await db.select<{ certificate_path: string | null }>("experts", `id=eq.${expertId}&select=certificate_path&limit=1`);
  const path = rows[0]?.certificate_path;
  if (!path) throw new ApiError("invalid_request", "इस expert ने certificate नहीं डाला।");
  const res = await storage(env, `/object/sign/${CERT_BUCKET}/${path}`, {
    method: "POST",
    body: JSON.stringify({ expiresIn: 300 }),
    contentType: "application/json",
  });
  if (!res.ok) throw new ApiError("provider_unavailable");
  const data = (await res.json()) as { signedURL?: unknown };
  if (typeof data.signedURL !== "string") throw new ApiError("provider_unavailable");
  const base = env.SUPABASE_URL.replace(/\/+$/, "");
  return json({ url: `${base}/storage/v1${data.signedURL}`, expires_in: 300 });
}

async function adminPayoutList(db: SupabaseClient): Promise<Response> {
  const rows = await db.select<Record<string, unknown>>(
    "expert_payouts",
    `status=eq.requested&select=id,expert_id,amount_paise,upi_id,status,created_at,experts(name)&order=created_at.asc&limit=100`,
  );
  return json({ payouts: rows });
}

// ---------- Admin ----------

async function adminPendingExperts(db: SupabaseClient): Promise<Response> {
  const rows = await db.select<ExpertRow & { created_at: string }>(
    "experts",
    `is_approved=eq.false&select=id,name,category,experience_years,bio,upi_id,certificate_path,created_at&order=created_at.asc&limit=100`,
  );
  return json({ experts: rows });
}

async function adminApprove(db: SupabaseClient, expertId: string): Promise<Response> {
  await db.update("experts", `id=eq.${expertId}`, { is_approved: true, approved_at: new Date().toISOString() });
  return json({ ok: true });
}

async function adminPayout(db: SupabaseClient, payoutId: string, action: "paid" | "rejected"): Promise<Response> {
  const rows = await db.select<{ id: string; expert_id: string; amount_paise: number; status: string }>(
    "expert_payouts",
    `id=eq.${payoutId}&select=id,expert_id,amount_paise,status&limit=1`,
  );
  const p = rows[0];
  if (!p || p.status !== "requested") throw new ApiError("invalid_request", "यह payout अब खुला नहीं है।");
  if (action === "paid") {
    // Wallet se ghatao, phir status badlo. Ek hi payout do baar nahi ghatega (status shart mein hai).
    await db.update("expert_payouts", `id=eq.${p.id}&status=eq.requested`, {
      status: "paid",
      paid_at: new Date().toISOString(),
    });
    await db.insert("expert_wallet_entries", { expert_id: p.expert_id, kind: "payout", amount_paise: -p.amount_paise });
  } else {
    await db.update("expert_payouts", `id=eq.${p.id}&status=eq.requested`, { status: "rejected" });
  }
  return json({ ok: true });
}

// ---------- Router ----------

export async function handleVerification(request: Request, env: Env): Promise<Response> {
  const traceId = crypto.randomUUID();
  try {
    const url = new URL(request.url);
    const path = url.pathname.replace(/^\/api\/verification/, "");
    const method = request.method;
    const db = createSupabase(env);

    if (method === "GET" && path === "/experts") return await listExperts(url, db);

    const user = await authenticate(request, env);

    if (method === "POST" && path === "/tickets") return await createTicket(request, env, user, db);
    if (method === "GET" && path === "/tickets/mine") return await myTickets(user, db);
    const rate = /^\/tickets\/([0-9a-f-]{36})\/rate$/i.exec(path);
    if (method === "POST" && rate) return await rateTicket(request, user, db, uuid(rate[1]));

    if (method === "POST" && path === "/expert/register") return await registerExpert(request, user, db);
    if (method === "GET" && path === "/expert/me") return await expertMe(user, db);
    const respond = /^\/expert\/tickets\/([0-9a-f-]{36})\/respond$/i.exec(path);
    if (method === "POST" && respond) return await respondTicket(request, user, db, uuid(respond[1]));
    if (method === "POST" && path === "/expert/payout") return await requestPayout(user, db);
    if (method === "POST" && path === "/expert/certificate") return await uploadCertificate(request, env, user, db);

    if (path.startsWith("/admin/")) {
      requireAdmin(user, env);
      if (method === "GET" && path === "/admin/experts") return await adminPendingExperts(db);
      if (method === "GET" && path === "/admin/payouts") return await adminPayoutList(db);
      const cert = /^\/admin\/experts\/([0-9a-f-]{36})\/certificate$/i.exec(path);
      if (method === "GET" && cert) return await adminCertificateLink(env, db, uuid(cert[1]));
      const approve = /^\/admin\/experts\/([0-9a-f-]{36})\/approve$/i.exec(path);
      if (method === "POST" && approve) return await adminApprove(db, uuid(approve[1]));
      const payout = /^\/admin\/payouts\/([0-9a-f-]{36})\/(paid|reject)$/i.exec(path);
      if (method === "POST" && payout) {
        return await adminPayout(db, uuid(payout[1]), payout[2] === "paid" ? "paid" : "rejected");
      }
    }

    throw new ApiError("invalid_request");
  } catch (err) {
    console.error(JSON.stringify({ event: "verification_request_failed", code: err instanceof ApiError ? err.code : "internal", request_id: traceId }));
    return toErrorResponse(err, traceId);
  }
}
