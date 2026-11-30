// Sthamly AI Worker: Expert / Partner (CSC, CA, वकील) routes.
//   GET  /api/experts?city=&pincode=     -> us area ke active partners (bina login). Phone kabhi nahi jaata.
//   POST /api/experts/leads              -> WhatsApp OTP login zaroori, din mein 2 lead tak. WhatsApp link deta hai.
//   GET  /api/experts/leads/due-rating   -> 24 ghante purani, abhi tak bina rating wali ek lead.
//   POST /api/experts/leads/:id/rate     -> 1-5 rating, sirf 24 ghante ke baad, sirf lead ka maalik.
// Khaali list ka matlab "इस क्षेत्र में अभी उपलब्ध नहीं (Not Available)". Ye error nahi hai.

import { authenticate, type AuthUser } from "../auth";
import type { Env } from "../env";
import { ApiError } from "../errors";
import { reserveDailySlot } from "../daily-limiter";
import { createSupabase, type SupabaseClient } from "../supabase";
import { istToday } from "./market";

export const LEADS_PER_DAY = 2;
const RATING_DELAY_MS = 24 * 60 * 60 * 1000;
const MAX_QUESTION_CHARS = 300;
const LIST_SIZE = 5;
const LIST_FETCH = 50;

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const CITY_RE = /^[\p{L}\p{M} .'-]{2,40}$/u;
const PINCODE_RE = /^\d{6}$/;
const PHONE_LOGIN_RE = /^\+?\d{8,15}$/;

export type PartnerCategory = "csc" | "ca" | "lawyer";

// Database ki row (snake_case). Ye server ke bahar nahi jaati, sirf ExpertView jaati hai.
export interface PartnerRow {
  id: string;
  name: string;
  category: PartnerCategory;
  city: string;
  pincode: string | null;
  specialty: string;
  verified: boolean;
  rating_sum: number;
  rating_count: number;
}

// Client ko jaane wala shape (camelCase). Isme phone nahi hai.
export interface ExpertView {
  id: string;
  name: string;
  category: PartnerCategory;
  city: string;
  verified: boolean;
  specialty: string;
  rating: number;
  ratingCount: number;
}

// Shahar ka naam: sirf letters, space, dot, apostrophe, dash. Galat ho to null.
export function parseCity(raw: string | null): string | null {
  if (raw === null) return null;
  const v = raw.trim();
  return CITY_RE.test(v) ? v : null;
}

export function parsePincode(raw: string | null): string | null {
  if (raw === null) return null;
  const v = raw.trim();
  return PINCODE_RE.test(v) ? v : null;
}

// Average rating, ek dashamlav tak. Koi rating nahi to 0.
export function ratingOf(sum: number, count: number): number {
  if (count <= 0) return 0;
  return Math.round((sum / count) * 10) / 10;
}

export function toExpertView(row: PartnerRow): ExpertView {
  return {
    id: row.id,
    name: row.name,
    category: row.category,
    city: row.city,
    verified: row.verified,
    specialty: row.specialty,
    rating: ratingOf(row.rating_sum, row.rating_count),
    ratingCount: row.rating_count,
  };
}

// PostgREST ka "or" filter: shahar ya pincode, dono mein se jo diya ho. Dono khaali ho to null.
export function buildPartnerFilter(city: string | null, pincode: string | null): string | null {
  const parts: string[] = [];
  if (city !== null) parts.push(`city.ilike.${encodeURIComponent(city)}`);
  if (pincode !== null) parts.push(`pincode.eq.${pincode}`);
  if (parts.length === 0) return null;
  return `or=(${parts.join(",")})`;
}

// wa.me link. Number sirf digits (country code ke saath) hona chahiye.
export function whatsappUrl(digits: string, text: string): string {
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
}

// Expert lead ke liye login: Supabase phone (WhatsApp OTP) login. Google ya email wale user ka phone nahi hota.
export function isLoginWithPhone(user: Pick<AuthUser, "phone">): boolean {
  return user.phone !== null && PHONE_LOGIN_RE.test(user.phone);
}

// Rating tab maangi jaati hai jab lead 24 ghante purani ho.
export function isRatingDue(createdAtIso: string, nowMs: number): boolean {
  const created = Date.parse(createdAtIso);
  if (!Number.isFinite(created)) return false;
  return nowMs - created >= RATING_DELAY_MS;
}

export function parseRating(value: unknown): number | null {
  if (typeof value !== "number" || !Number.isInteger(value)) return null;
  return value >= 1 && value <= 5 ? value : null;
}

export function parseQuestion(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const v = value.trim();
  if (v.length === 0 || Array.from(v).length > MAX_QUESTION_CHARS) return null;
  return v;
}

export function parseUuid(value: unknown): string | null {
  return typeof value === "string" && UUID_RE.test(value) ? value.toLowerCase() : null;
}

export function leadMessage(question: string): string {
  return `नमस्ते, मैं Sthamly से आया हूँ। मेरा सवाल: ${question}`;
}

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" },
  });
}

async function readJsonObject(request: Request): Promise<Record<string, unknown>> {
  let parsed: unknown;
  try {
    parsed = await request.json();
  } catch {
    throw new ApiError("invalid_request", "अनुरोध सही नहीं है।");
  }
  if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
    throw new ApiError("invalid_request", "अनुरोध सही नहीं है।");
  }
  return parsed as Record<string, unknown>;
}

function requirePhoneLogin(user: AuthUser): void {
  if (!isLoginWithPhone(user)) {
    throw new ApiError("unauthenticated", "एक्सपर्ट से जुड़ने के लिए WhatsApp OTP से लॉग-इन करें।");
  }
}

async function listExperts(url: URL, db: SupabaseClient): Promise<Response> {
  const rawCity = url.searchParams.get("city");
  const rawPincode = url.searchParams.get("pincode");
  const city = parseCity(rawCity);
  const pincode = parsePincode(rawPincode);
  if (rawCity !== null && rawCity.trim() !== "" && city === null) {
    throw new ApiError("invalid_request", "शहर का नाम सही नहीं है।");
  }
  if (rawPincode !== null && rawPincode.trim() !== "" && pincode === null) {
    throw new ApiError("invalid_request", "पिनकोड 6 अंकों का होना चाहिए।");
  }

  const filter = buildPartnerFilter(city, pincode);
  if (filter === null) return json({ experts: [] });

  const rows = await db.select<PartnerRow>(
    "partners",
    `select=id,name,category,city,pincode,specialty,verified,rating_sum,rating_count&status=eq.active&${filter}&limit=${LIST_FETCH}`,
  );
  const experts = rows
    .map(toExpertView)
    .sort((a, b) => b.rating - a.rating || b.ratingCount - a.ratingCount)
    .slice(0, LIST_SIZE);
  return json({ experts });
}

async function createLead(request: Request, env: Env, db: SupabaseClient): Promise<Response> {
  const user = await authenticate(request, env);
  requirePhoneLogin(user);

  const body = await readJsonObject(request);
  const partnerId = parseUuid(body.partner_id);
  const question = parseQuestion(body.question);
  if (partnerId === null || question === null) {
    throw new ApiError("invalid_request", "एक्सपर्ट और सवाल दोनों सही भेजें।");
  }

  // Strict limit: pehle ginti, phir kaam. Spam lead rokne ke liye.
  let slot;
  try {
    slot = await reserveDailySlot(env, `lead:${user.id}`, istToday(), LEADS_PER_DAY);
  } catch {
    throw new ApiError("internal");
  }
  if (!slot.allowed) {
    throw new ApiError(
      "rate_limited",
      `आज के लिए एक्सपर्ट लीड की सीमा (${LEADS_PER_DAY}) पूरी हो गई है। कल फिर कोशिश करें।`,
    );
  }

  const partners = await db.select<{ id: string; whatsapp: string }>(
    "partners",
    `select=id,whatsapp&id=eq.${partnerId}&status=eq.active&limit=1`,
  );
  const partner = partners[0];
  if (partner === undefined) {
    throw new ApiError("invalid_request", "यह एक्सपर्ट अभी उपलब्ध नहीं है।");
  }

  const inserted = await db.insert<{ id: string }>("expert_leads", {
    user_id: user.id,
    partner_id: partnerId,
    question,
  });
  const leadId = inserted[0]?.id ?? null;
  if (leadId === null) throw new ApiError("internal");

  return json({ lead_id: leadId, whatsapp_url: whatsappUrl(partner.whatsapp, leadMessage(question)) });
}

async function dueRating(request: Request, env: Env, db: SupabaseClient): Promise<Response> {
  const user = await authenticate(request, env);
  const cutoff = new Date(Date.now() - RATING_DELAY_MS).toISOString();
  const leads = await db.select<{ id: string; partner_id: string }>(
    "expert_leads",
    `select=id,partner_id&user_id=eq.${user.id}&rated_at=is.null&created_at=lte.${encodeURIComponent(cutoff)}&order=created_at.asc&limit=1`,
  );
  const lead = leads[0];
  if (lead === undefined) return json({ due: null });

  const partners = await db.select<{ name: string }>(
    "partners",
    `select=name&id=eq.${lead.partner_id}&limit=1`,
  );
  return json({ due: { lead_id: lead.id, partner_name: partners[0]?.name ?? "एक्सपर्ट" } });
}

async function rateLead(request: Request, env: Env, db: SupabaseClient, leadId: string): Promise<Response> {
  const user = await authenticate(request, env);
  const body = await readJsonObject(request);
  const rating = parseRating(body.rating);
  if (rating === null) throw new ApiError("invalid_request", "रेटिंग 1 से 5 के बीच होनी चाहिए।");

  const leads = await db.select<{ id: string; partner_id: string; created_at: string; rated_at: string | null }>(
    "expert_leads",
    `select=id,partner_id,created_at,rated_at&id=eq.${leadId}&user_id=eq.${user.id}&limit=1`,
  );
  const lead = leads[0];
  if (lead === undefined) throw new ApiError("invalid_request", "यह लीड आपकी नहीं है।");
  if (lead.rated_at !== null) throw new ApiError("invalid_request", "इस लीड की रेटिंग पहले ही दी जा चुकी है।");
  if (!isRatingDue(lead.created_at, Date.now())) {
    throw new ApiError("invalid_request", "रेटिंग 24 घंटे बाद दी जा सकती है।");
  }

  // Condition ke saath update: do baar bheja gaya ho to dusri baar kuch nahi badhta.
  const updated = await db.update<{ id: string }>(
    "expert_leads",
    `id=eq.${leadId}&rated_at=is.null`,
    { rating, rated_at: new Date().toISOString() },
  );
  if (updated.length === 0) throw new ApiError("invalid_request", "इस लीड की रेटिंग पहले ही दी जा चुकी है।");

  const partners = await db.select<{ rating_sum: number; rating_count: number }>(
    "partners",
    `select=rating_sum,rating_count&id=eq.${lead.partner_id}&limit=1`,
  );
  const partner = partners[0];
  if (partner !== undefined) {
    await db.update("partners", `id=eq.${lead.partner_id}`, {
      rating_sum: partner.rating_sum + rating,
      rating_count: partner.rating_count + 1,
    });
  }
  return json({ ok: true });
}

export async function handleExperts(request: Request, env: Env): Promise<Response> {
  const url = new URL(request.url);
  const path = url.pathname;
  const method = request.method;
  const db = createSupabase(env);

  if (path === "/api/experts" && method === "GET") return listExperts(url, db);
  if (path === "/api/experts/leads" && method === "POST") return createLead(request, env, db);
  if (path === "/api/experts/leads/due-rating" && method === "GET") return dueRating(request, env, db);

  const rate = /^\/api\/experts\/leads\/([^/]+)\/rate$/.exec(path);
  if (rate !== null && method === "POST") {
    const leadId = parseUuid(rate[1]);
    if (leadId === null) throw new ApiError("invalid_request", "लीड की पहचान सही नहीं है।");
    return rateLead(request, env, db, leadId);
  }

  throw new ApiError("invalid_request", "रास्ता नहीं मिला।");
}
