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

export async function handleAppReview(request: Request, env: Env): Promise<Response> {
  const traceId = crypto.randomUUID();
  try {
    const user = await authenticate(request, env);
    const db = createSupabase(env);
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
