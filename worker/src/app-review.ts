// Sthamly worker: ऐप की समीक्षा. हर यूज़र एक बार में 1-5 स्टार और छोटा कमेंट दे सकता है, बाद में बदल भी सकता है।
// GET  /api/app-review  -> मेरी समीक्षा (अगर है)
// POST /api/app-review  -> { rating, comment? } सेव या अपडेट (upsert)
// सार्वजनिक दिखाना admin मंज़ूरी से होगा (is_public), इसलिए यहाँ से कुछ सार्वजनिक नहीं होता।

import { authenticate, type AuthUser } from "./auth";
import { ApiError, toErrorResponse } from "./errors";
import { createSupabase, type SupabaseClient } from "./supabase";
import type { Env } from "./env";

const MAX_BODY_BYTES = 2048;
const MAX_COMMENT_CHARS = 500;

export interface AppReviewInput {
  rating: number;
  comment: string | null;
}

export interface AppReviewRow {
  rating: number;
  comment: string | null;
  updated_at: string;
}

function invalid(message?: string): ApiError {
  return new ApiError("invalid_request", message);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

// Body ko jaanchta hai. Galat ho to saaf sandesh ke saath ApiError dega.
export function parseAppReview(raw: string): AppReviewInput {
  if (new TextEncoder().encode(raw).byteLength > MAX_BODY_BYTES) throw invalid();
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw invalid();
  }
  if (!isRecord(parsed)) throw invalid();

  const rating = parsed.rating;
  if (typeof rating !== "number" || !Number.isInteger(rating) || rating < 1 || rating > 5) {
    throw invalid("रेटिंग 1 से 5 के बीच होनी चाहिए।");
  }

  let comment: string | null = null;
  if (parsed.comment !== undefined && parsed.comment !== null) {
    if (typeof parsed.comment !== "string") throw invalid();
    const trimmed = parsed.comment.trim();
    if (Array.from(trimmed).length > MAX_COMMENT_CHARS) {
      throw invalid(`कमेंट ${MAX_COMMENT_CHARS} अक्षर से ज़्यादा नहीं हो सकता।`);
    }
    comment = trimmed.length > 0 ? trimmed : null;
  }
  return { rating, comment };
}

async function readMine(db: SupabaseClient, userId: string): Promise<AppReviewRow | null> {
  const rows = await db.select<AppReviewRow>(
    "app_reviews",
    `user_id=eq.${userId}&select=rating,comment,updated_at&limit=1`,
  );
  return rows[0] ?? null;
}

async function handleGet(db: SupabaseClient, user: AuthUser): Promise<Response> {
  const mine = await readMine(db, user.id);
  return json({ review: mine });
}

async function handlePost(request: Request, db: SupabaseClient, user: AuthUser): Promise<Response> {
  const input = parseAppReview(await request.text());
  // Ek hi row per user: upsert user_id par.
  const saved = await db.insert<AppReviewRow>(
    "app_reviews",
    {
      user_id: user.id,
      rating: input.rating,
      comment: input.comment,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "user_id", conflict: "merge" },
  );
  return json({ review: saved[0] ?? { rating: input.rating, comment: input.comment, updated_at: new Date().toISOString() } });
}

// Admin ki sachi: ADMIN_USER_IDS (Cloudflare secret) mein jo ID hai, wahi.
function requireAdmin(user: AuthUser, env: Env): void {
  const ids = (env.ADMIN_USER_IDS ?? "").split(",").map((x) => x.trim()).filter(Boolean);
  if (!ids.includes(user.id)) throw new ApiError("unauthenticated", "यह सिर्फ़ admin के लिए है।");
}

// Sirf sahi UUID aur true/false wale badlaav chalte hain.
export function parseVisibility(raw: string): { id: string; is_public: boolean } {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw invalid();
  }
  if (!isRecord(parsed) || typeof parsed.id !== "string" || typeof parsed.is_public !== "boolean") {
    throw invalid();
  }
  if (!UUID_RE.test(parsed.id)) throw invalid();
  return { id: parsed.id.toLowerCase(), is_public: parsed.is_public };
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export interface PublicReviewsPayload {
  count: number;
  average: number | null;
  reviews: { rating: number; comment: string; updated_at: string }[];
}

// Sirf admin ki manzoor ki hui, aur comment wali samiksha (naam ya ID nahi).
async function handlePublic(db: SupabaseClient): Promise<Response> {
  // Public read homepage par chalti hai. DB ki koi error (jaise grant ki kami) homepage ko 500 na de:
  // khali list bhejo aur log karo.
  let rows: { rating: number; comment: string | null; updated_at: string }[] = [];
  try {
    rows = await db.select<{ rating: number; comment: string | null; updated_at: string }>(
      "app_reviews",
      "is_public=eq.true&select=rating,comment,updated_at&order=updated_at.desc&limit=200",
    );
  } catch (err) {
    console.error("app_review_public_failed", err instanceof Error ? err.message : String(err));
  }
  const count = rows.length;
  const average = count > 0 ? Math.round((rows.reduce((a, r) => a + r.rating, 0) / count) * 10) / 10 : null;
  const reviews = rows
    .filter((r) => r.comment !== null && r.comment.length > 0)
    .slice(0, 12)
    .map((r) => ({ rating: r.rating, comment: r.comment ?? "", updated_at: r.updated_at }));
  const payload: PublicReviewsPayload = { count, average, reviews };
  return new Response(JSON.stringify(payload), {
    status: 200,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "public, max-age=300" },
  });
}

async function handleAdminList(db: SupabaseClient): Promise<Response> {
  const rows = await db.select<Record<string, unknown>>(
    "app_reviews",
    "select=id,user_id,rating,comment,is_public,updated_at&order=updated_at.desc&limit=100",
  );
  return json({ reviews: rows });
}

async function handleAdminSetVisibility(request: Request, db: SupabaseClient): Promise<Response> {
  const input = parseVisibility(await request.text());
  const rows = await db.update<Record<string, unknown>>(
    "app_reviews",
    `id=eq.${input.id}`,
    { is_public: input.is_public },
  );
  if (rows.length === 0) throw invalid("समीक्षा नहीं मिली।");
  return json({ id: input.id, is_public: input.is_public });
}

export async function handleAppReview(request: Request, env: Env): Promise<Response> {
  const traceId = crypto.randomUUID();
  try {
    const url = new URL(request.url);
    const path = url.pathname.replace(/\/+$/, "");
    const db = createSupabase(env);

    if (path === "/api/app-review/public") {
      if (request.method !== "GET") throw invalid();
      return await handlePublic(db);
    }

    const user = await authenticate(request, env);

    if (path === "/api/app-review/admin") {
      requireAdmin(user, env);
      if (request.method === "GET") return await handleAdminList(db);
      if (request.method === "PATCH") return await handleAdminSetVisibility(request, db);
      throw invalid();
    }

    if (path !== "/api/app-review") throw invalid();
    switch (request.method) {
      case "GET":
        return await handleGet(db, user);
      case "POST":
        return await handlePost(request, db, user);
      default:
        throw invalid();
    }
  } catch (err) {
    return toErrorResponse(err, traceId);
  }
}

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" },
  });
}
