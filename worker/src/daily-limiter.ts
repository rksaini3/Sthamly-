// Sthamly AI Worker: rozana ki sakht ginti (Durable Object).
// Har key (jaise guest:<id>, ip:<hash>, lead:<user>) ka apna Durable Object hai. Check aur badhana ek hi
// object mein hota hai, isliye do tez requests bhi limit paar nahi kar sakti. (KV mein ye race hota tha.)
// Object ke andar storage ke operations input gate se ek-ek karke chalte hain, isliye ye safe hai.

import type { Env } from "./env";

export interface DailyCounter {
  day: string;
  count: number;
}

export interface ReserveResult {
  allowed: boolean;
  next: DailyCounter;
}

const DAY_RE = /^\d{4}-\d{2}-\d{2}$/;
const MAX_LIMIT = 1000;

// Pure faisla: current counter aur aaj ka din dekh kar. Din badla to ginti 0 se shuru.
// Limit par pahunch chuke ho to allowed=false aur counter nahi badhta.
export function reserveDaily(current: DailyCounter | null, day: string, limit: number): ReserveResult {
  const base: DailyCounter = current !== null && current.day === day ? current : { day, count: 0 };
  if (base.count >= limit) return { allowed: false, next: base };
  return { allowed: true, next: { day, count: base.count + 1 } };
}

// Request body ko check karta hai. Galat ho to null.
export function parseReserveBody(value: unknown): { day: string; limit: number } | null {
  if (typeof value !== "object" || value === null) return null;
  const v = value as Record<string, unknown>;
  if (typeof v.day !== "string" || !DAY_RE.test(v.day)) return null;
  if (typeof v.limit !== "number" || !Number.isInteger(v.limit) || v.limit < 1 || v.limit > MAX_LIMIT) {
    return null;
  }
  return { day: v.day, limit: v.limit };
}

const STORAGE_KEY = "counter";

// Durable Object class. wrangler.toml mein binding DAILY_LIMITER hai.
export class DailyLimiter {
  constructor(private readonly state: DurableObjectState) {}

  async fetch(request: Request): Promise<Response> {
    if (request.method !== "POST") return new Response("method_not_allowed", { status: 405 });

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return new Response("bad_body", { status: 400 });
    }
    const parsed = parseReserveBody(body);
    if (parsed === null) return new Response("bad_body", { status: 400 });

    const current = (await this.state.storage.get<DailyCounter>(STORAGE_KEY)) ?? null;
    const result = reserveDaily(current, parsed.day, parsed.limit);
    if (result.allowed) await this.state.storage.put(STORAGE_KEY, result.next);

    return Response.json({ allowed: result.allowed, count: result.next.count });
  }
}

export interface ReserveSlot {
  allowed: boolean;
  count: number;
}

// Route se ise bulaate hain. Limiter na chale to error throw hota hai (fail-closed: guest ya lead
// ka count bypass na ho). Caller isse ApiError mein badalta hai.
export async function reserveDailySlot(
  env: Pick<Env, "DAILY_LIMITER">,
  key: string,
  day: string,
  limit: number,
): Promise<ReserveSlot> {
  const id = env.DAILY_LIMITER.idFromName(key);
  const stub = env.DAILY_LIMITER.get(id);
  const res = await stub.fetch("https://limiter.internal/reserve", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ day, limit }),
  });
  if (!res.ok) throw new Error(`daily_limiter_failed_${res.status}`);
  const data = (await res.json()) as { allowed?: unknown; count?: unknown };
  if (typeof data.allowed !== "boolean" || typeof data.count !== "number") {
    throw new Error("daily_limiter_bad_body");
  }
  return { allowed: data.allowed, count: data.count };
}
