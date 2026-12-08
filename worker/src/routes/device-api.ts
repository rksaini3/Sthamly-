// Sthamly Worker: device readings. Device apni API key (sk_sthamly_...) se number + time bhejta hai.
// POST /v1/device/readings   { device?: string, readings: [{ value: number, at?: ISO time }] }  (ek baar mein 100 tak)
// GET  /v1/device/readings?device=...&limit=50   naye se purane tak wapas
// Auth aur roz ki limit wahi hai jo optimize API ki hai (routes/optimize-api.ts).

import type { Env } from "../env";
import { createSupabase } from "../supabase";
import { authKey, DAILY_LIMIT } from "./optimize-api";

const MAX_BODY_BYTES = 32 * 1024;
export const MAX_READINGS = 100;
const DEFAULT_DEVICE = "device";
const DEVICE_RE = /^[\p{L}\p{N} ._-]{1,40}$/u;
const MAX_ABS_VALUE = 1e12;
const MAX_PAST_MS = 365 * 24 * 60 * 60 * 1000;
const MAX_FUTURE_MS = 24 * 60 * 60 * 1000;

export interface Reading {
  value: number;
  recordedAt: string; // ISO
}

export type ParseResult<T> = { ok: true; value: T } | { ok: false; message: string };

// Pure: input check (test ke liye alag). Galat ho to saaf sandesh.
export function parseReadingsBody(v: unknown, now: number = Date.now()): ParseResult<{ device: string; readings: Reading[] }> {
  if (typeof v !== "object" || v === null) return { ok: false, message: "JSON object bhejein." };
  const o = v as { device?: unknown; readings?: unknown };

  let device = DEFAULT_DEVICE;
  if (o.device !== undefined) {
    if (typeof o.device !== "string" || !DEVICE_RE.test(o.device.trim())) {
      return { ok: false, message: "device ka naam 1 se 40 akshar, bina special chihnon ke." };
    }
    device = o.device.trim();
  }

  if (!Array.isArray(o.readings) || o.readings.length === 0) {
    return { ok: false, message: "readings ek list ho, jisme kam se kam 1 entry ho." };
  }
  if (o.readings.length > MAX_READINGS) {
    return { ok: false, message: `ek baar mein ${MAX_READINGS} readings tak.` };
  }

  const readings: Reading[] = [];
  for (let i = 0; i < o.readings.length; i++) {
    const r = o.readings[i] as { value?: unknown; at?: unknown } | null;
    if (typeof r !== "object" || r === null) return { ok: false, message: `reading ${i + 1} galat hai.` };
    if (typeof r.value !== "number" || !Number.isFinite(r.value) || Math.abs(r.value) > MAX_ABS_VALUE) {
      return { ok: false, message: `reading ${i + 1} ki value ek sahi number honi chahiye.` };
    }
    let when = now;
    if (r.at !== undefined) {
      const t = typeof r.at === "string" ? Date.parse(r.at) : NaN;
      if (!Number.isFinite(t)) return { ok: false, message: `reading ${i + 1} ka time ISO format mein ho.` };
      if (t > now + MAX_FUTURE_MS || t < now - MAX_PAST_MS) {
        return { ok: false, message: `reading ${i + 1} ka time bahut aage ya bahut peeche hai.` };
      }
      when = t;
    }
    readings.push({ value: r.value, recordedAt: new Date(when).toISOString() });
  }
  return { ok: true, value: { device, readings } };
}

// Pure: GET ke query parameters.
export function parseQuery(url: URL): ParseResult<{ device: string; limit: number }> {
  const deviceRaw = url.searchParams.get("device") ?? DEFAULT_DEVICE;
  if (!DEVICE_RE.test(deviceRaw.trim())) return { ok: false, message: "device ka naam galat hai." };
  const limitRaw = url.searchParams.get("limit");
  let limit = 50;
  if (limitRaw !== null) {
    const n = Number(limitRaw);
    if (!Number.isInteger(n) || n < 1 || n > 200) return { ok: false, message: "limit 1 se 200 ke beech ho." };
    limit = n;
  }
  return { ok: true, value: { device: deviceRaw.trim(), limit } };
}

function json(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json; charset=utf-8" },
  });
}

function fail(status: number, code: string, message: string): Response {
  return json(status, { error: { code, message } });
}

export async function handleDeviceApi(request: Request, env: Env): Promise<Response> {
  const url = new URL(request.url);
  if (url.pathname !== "/v1/device/readings") return fail(404, "not_found", "Endpoint nahi mila.");
  if (request.method !== "POST" && request.method !== "GET") {
    return fail(405, "method_not_allowed", "Sirf GET ya POST allowed hai.");
  }

  const key = await authKey(request, env);
  if (!key) return fail(401, "unauthenticated", "API key galat hai ya band ho chuki hai. Authorization: Bearer <key> bhejein.");

  const db = createSupabase(env);
  const day = new Date().toISOString().slice(0, 10);
  const allowed = await db.rpc<boolean>("consume_api_call", { p_key: key.keyId, p_day: day, p_limit: DAILY_LIMIT });
  if (!allowed) return fail(429, "rate_limited", `Aaj ki ${DAILY_LIMIT} calls khatam. Kal phir koshish karein.`);

  if (request.method === "GET") {
    const q = parseQuery(url);
    if (!q.ok) return fail(400, "invalid", q.message);
    const rows = await db.select<{ value: number; recorded_at: string }>(
      "device_readings",
      `user_id=eq.${key.userId}&device=eq.${encodeURIComponent(q.value.device)}` +
        `&select=value,recorded_at&order=recorded_at.desc&limit=${q.value.limit}`,
    );
    return json(200, {
      device: q.value.device,
      readings: rows.map((r) => ({ value: r.value, recorded_at: r.recorded_at })),
    });
  }

  const raw = await request.text();
  if (raw.length > MAX_BODY_BYTES) return fail(413, "too_large", "Request bahut badi hai.");
  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return fail(400, "invalid_json", "JSON sahi nahi hai.");
  }
  const parsed = parseReadingsBody(body);
  if (!parsed.ok) return fail(400, "invalid", parsed.message);

  const rows = parsed.value.readings.map((r) => ({
    user_id: key.userId,
    key_id: key.keyId,
    device: parsed.value.device,
    value: r.value,
    recorded_at: r.recordedAt,
  }));
  await db.insert("device_readings", rows);
  return json(201, { saved: rows.length, device: parsed.value.device });
}
