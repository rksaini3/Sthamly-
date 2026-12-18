// Sthamly AI Worker: public optimization API. POST /v1/optimize/route | /knapsack | /schedule
// Auth: Authorization: Bearer sk_sthamly_... (Sthamly settings se banaen). Roz ki limit per key.
// Sab hisaab classical code se hai (koi AI ya quantum nahi). Limits neeche MAX_* mein.
import type { Env } from "../env";
import { createSupabase } from "../supabase";
import { sha256Hex } from "../optimizer/keys";
import { loadSubscription } from "../plan";
import { monthlyApiCapFor, monthlyCallsForUser } from "../api-usage";
import { API_CALL_PAISE, debitApiCall, walletBalancePaise } from "../api-wallet";
import { optimizeRoute, type Metric, type Stop } from "../optimizer/routeOptimizer";
import { solveKnapsack, MAX_BUDGET, MAX_KNAP_ITEMS, type KnapItem } from "../optimizer/knapsack";
import { solveSchedule, MAX_JOBS, MAX_MACHINES, type Job } from "../optimizer/jobShop";
import { addApiSpend, enforceMemberCap } from "../spend-cap";

export const DAILY_LIMIT = 200; // free tier: ek key par roz 200 call
export const PER_MINUTE_LIMIT = 30; // ek key par ek minute mein 30 call (burst se bachne ke liye)

// Ek minute ki ginti KV (STATE) mein. KV par read-then-write hai, isliye ye mota (coarse) limit hai, sateek nahi.
// Daily limit ka atomic RPC wahi rahega; ye pehle chalta hai taaki minute wali rejected call daily quota na kharche.
export interface MinuteStore {
  get(key: string): Promise<string | null>;
  put(key: string, value: string, options?: { expirationTtl?: number }): Promise<void>;
}

export async function minuteAllowed(
  state: MinuteStore,
  keyId: string,
  nowMs: number,
): Promise<boolean> {
  const minute = Math.floor(nowMs / 60000);
  const k = `apirl:${keyId}:${minute}`;
  const used = Number((await state.get(k)) ?? "0");
  if (used >= PER_MINUTE_LIMIT) return false;
  await state.put(k, String(used + 1), { expirationTtl: 120 });
  return true;
}
const MAX_BODY_BYTES = 64 * 1024;
const MAX_ROUTE_STOPS = 30;

type Parsed<T> = { ok: true; value: T } | { ok: false; message: string };

function json(status: number, body: unknown, extra: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", ...extra },
  });
}

function fail(status: number, code: string, message: string): Response {
  return json(status, { error: { code, message } });
}

// ---------- Input validation (pure, tests mein check) ----------

export function parseRouteBody(v: unknown): Parsed<{ stops: Stop[]; metric: Metric }> {
  const o = v as { stops?: unknown; metric?: unknown } | null;
  const metric: Metric = o?.metric === "geo" ? "geo" : "plane";
  if (o?.metric !== undefined && o.metric !== "plane" && o.metric !== "geo") {
    return { ok: false, message: "metric 'plane' ya 'geo' ho." };
  }
  if (!Array.isArray(o?.stops)) return { ok: false, message: "stops ek list ho." };
  if (o.stops.length < 2) return { ok: false, message: "kam se kam 2 stops chahiye." };
  if (o.stops.length > MAX_ROUTE_STOPS) return { ok: false, message: `zyada se zyada ${MAX_ROUTE_STOPS} stops.` };
  const stops: Stop[] = [];
  for (let i = 0; i < o.stops.length; i++) {
    const s = o.stops[i] as { name?: unknown; x?: unknown; y?: unknown } | null;
    const x = Number(s?.x), y = Number(s?.y);
    if (!Number.isFinite(x) || !Number.isFinite(y)) return { ok: false, message: `stop ${i + 1}: x aur y ank hon.` };
    if (metric === "geo" && (Math.abs(x) > 90 || Math.abs(y) > 180)) {
      return { ok: false, message: `stop ${i + 1}: lat -90..90 aur lon -180..180 ke beech ho.` };
    }
    stops.push({ name: typeof s?.name === "string" && s.name ? s.name : `stop ${i + 1}`, x, y });
  }
  return { ok: true, value: { stops, metric } };
}

export function parseKnapsackBody(v: unknown): Parsed<{ items: KnapItem[]; budget: number }> {
  const o = v as { items?: unknown; budget?: unknown } | null;
  if (!Array.isArray(o?.items)) return { ok: false, message: "items ek list ho." };
  if (o.items.length === 0 || o.items.length > MAX_KNAP_ITEMS) return { ok: false, message: `items 1 se ${MAX_KNAP_ITEMS} ke beech hon.` };
  const budget = Number(o?.budget);
  if (!Number.isInteger(budget) || budget < 0 || budget > MAX_BUDGET) {
    return { ok: false, message: `budget 0 se ${MAX_BUDGET} ke beech poora ank ho.` };
  }
  const items: KnapItem[] = [];
  for (let i = 0; i < o.items.length; i++) {
    const it = o.items[i] as { name?: unknown; cost?: unknown; value?: unknown } | null;
    const cost = Number(it?.cost), value = Number(it?.value);
    if (!Number.isInteger(cost) || cost <= 0) return { ok: false, message: `item ${i + 1}: cost poora ank (1 ya zyada) ho.` };
    if (!Number.isFinite(value) || value < 0) return { ok: false, message: `item ${i + 1}: value 0 ya zyada ho.` };
    items.push({ name: typeof it?.name === "string" && it.name ? it.name : `item ${i + 1}`, cost, value });
  }
  return { ok: true, value: { items, budget } };
}

export function parseScheduleBody(v: unknown): Parsed<{ jobs: Job[] }> {
  const o = v as { jobs?: unknown } | null;
  if (!Array.isArray(o?.jobs) || o.jobs.length === 0) return { ok: false, message: "jobs ek khaali nahi list ho." };
  if (o.jobs.length > MAX_JOBS) return { ok: false, message: `zyada se zyada ${MAX_JOBS} jobs.` };
  const jobs: Job[] = [];
  const machines = new Set<number>();
  for (let j = 0; j < o.jobs.length; j++) {
    const ops = o.jobs[j];
    if (!Array.isArray(ops) || ops.length === 0) return { ok: false, message: `job ${j + 1}: kam se kam ek operation ho.` };
    const job: Job = [];
    for (const op of ops as Array<{ machine?: unknown; time?: unknown }>) {
      const machine = Number(op?.machine), time = Number(op?.time);
      if (!Number.isInteger(machine) || machine < 1) return { ok: false, message: `job ${j + 1}: machine 1 se shuru ho.` };
      if (!Number.isInteger(time) || time < 1) return { ok: false, message: `job ${j + 1}: time poora ank (1 ya zyada) ho.` };
      machines.add(machine);
      job.push({ machine, time });
    }
    jobs.push(job);
  }
  if (machines.size > MAX_MACHINES) return { ok: false, message: `zyada se zyada ${MAX_MACHINES} machines.` };
  return { ok: true, value: { jobs } };
}

// ---------- Auth + roz ki limit ----------

// Key ka id aur malik (user_id). Device API bhi isi se auth karti hai.
export async function authKey(request: Request, env: Env): Promise<{ keyId: string; userId: string } | null> {
  const header = request.headers.get("authorization") ?? "";
  const m = header.match(/^Bearer\s+(sk_sthamly_[0-9a-f]{48})$/);
  if (!m) return null;
  const hash = await sha256Hex(m[1] ?? "");
  const db = createSupabase(env);
  const rows = await db.select<{ id: string; user_id: string }>(
    "api_keys",
    `key_hash=eq.${hash}&revoked_at=is.null&select=id,user_id`,
  );
  const row = rows[0];
  if (!row) return null;
  // last_used_at ab sach mein bharta hai (api-keys list mein dikhta hai). Fail ho to call nahi roki jaati.
  await db.update("api_keys", `id=eq.${row.id}`, { last_used_at: new Date().toISOString() }).catch(() => undefined);
  return { keyId: row.id, userId: row.user_id };
}

export async function handleOptimizeApi(request: Request, env: Env): Promise<Response> {
  const url = new URL(request.url);
  const op = url.pathname.replace(/^\/v1\/optimize\//, "");
  if (request.method !== "POST") return fail(405, "method_not_allowed", "Sirf POST allowed hai.");
  if (!["route", "knapsack", "schedule"].includes(op)) return fail(404, "not_found", "Endpoint nahi mila.");

  const key = await authKey(request, env);
  if (!key) return fail(401, "unauthenticated", "API key galat hai ya band ho chuki hai. Authorization: Bearer <key> bhejein.");

  if (!(await minuteAllowed(env.STATE, key.keyId, Date.now()))) {
    return fail(429, "rate_limited", `Ek minute mein ${PER_MINUTE_LIMIT} se zyada calls nahi. Thodi der baad koshish karein.`);
  }

  const db = createSupabase(env);
  const now = new Date();
  const day = now.toISOString().slice(0, 10);
  // Sangathan ke sadasya ki ₹ seema khatam ho to API bhi ruk jaati hai.
  await enforceMemberCap(db, key.userId, now);
  const sub = await loadSubscription(db, key.userId);
  const cap = monthlyApiCapFor(sub.plan);
  let chargeWallet = false;
  if (cap !== null) {
    // Mahine ki limit wale plan par seema mahine ki hai, roz ki nahi. Cap ke baad har call wallet se katti hai.
    const used = await monthlyCallsForUser(db, key.userId, now);
    if (used >= cap) {
      // Paisa sirf sahi jawab (200) par katega; yahan sirf itna dekhte hain ki balance hai ya nahi.
      if ((await walletBalancePaise(db, key.userId)) < API_CALL_PAISE) {
        return fail(429, "rate_limited", `Is mahine ki ${cap} calls khatam, aur API wallet mein balance kam hai. Wallet mein paisa daalein.`);
      }
      chargeWallet = true;
    }
    // Ginti sirf record ke liye (upar wali limit se nahi rukti).
    await db.rpc<boolean>("consume_api_call", { p_key: key.keyId, p_day: day, p_limit: 2147483647 });
  } else {
    const allowed = await db.rpc<boolean>("consume_api_call", { p_key: key.keyId, p_day: day, p_limit: DAILY_LIMIT });
    if (!allowed) {
      return fail(429, "rate_limited", `Aaj ki ${DAILY_LIMIT} calls khatam. Kal phir koshish karein.`);
    }
  }

  const res = await runOp(request, op);
  // Sadasya ka API kharcha: sirf sahi jawab par.
  if (res.status === 200) await addApiSpend(db, key.userId);
  // Wallet ka paisa tabhi katta hai jab call sahi nikli (200). Galat body ya server error par nahi.
  if (chargeWallet && res.status === 200) {
    await debitApiCall(db, key.userId);
  }
  return res;
}

async function runOp(request: Request, op: string): Promise<Response> {
  const raw = await request.text();
  if (raw.length > MAX_BODY_BYTES) return fail(413, "too_large", "Request bahut badi hai.");
  let body: unknown;
  try {
    body = JSON.parse(raw);
  } catch {
    return fail(400, "bad_json", "JSON galat hai.");
  }

  if (op === "route") {
    const p = parseRouteBody(body);
    if (!p.ok) return fail(400, "bad_request", p.message);
    const r = optimizeRoute(p.value.stops, p.value.metric);
    if (!r) return fail(400, "bad_request", "kam se kam 2 stops chahiye.");
    return json(200, {
      order: r.order.map((i) => p.value.stops[i]?.name ?? ""),
      order_index: r.order,
      distance: r.bestLength,
      start_distance: r.startLength,
      saving_percent: r.savingPct,
      unit: p.value.metric === "geo" ? "km" : "unit",
      note: "Doori seedhi hawai rekha ki hai, sadak ki nahi.",
    });
  }

  if (op === "knapsack") {
    const p = parseKnapsackBody(body);
    if (!p.ok) return fail(400, "bad_request", p.message);
    const r = solveKnapsack(p.value.items, p.value.budget);
    if (!r) return fail(400, "bad_request", "budget galat hai.");
    return json(200, {
      chosen: r.chosen.map((i) => p.value.items[i]?.name ?? ""),
      chosen_index: r.chosen,
      cost: r.cost,
      value: r.value,
      note: "Exact dynamic programming se, budget ke andar sabse zyada fayda.",
    });
  }

  const p = parseScheduleBody(body);
  if (!p.ok) return fail(400, "bad_request", p.message);
  const r = solveSchedule(p.value.jobs);
  if (!r) return fail(400, "bad_request", "jobs khaali hain.");
  return json(200, {
    makespan: r.makespan,
    greedy_makespan: r.greedyMakespan,
    sequence: r.seq,
    note: "Greedy aur seeded simulated annealing; ek hi input par hamesha wahi nateeja.",
  });
}
