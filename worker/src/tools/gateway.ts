// Sthamly AI worker: tool gateway. Har tool call yahin se hokar jaati hai.
// Kram: registry row padho -> enabled? -> role allowed? -> roz ki cap baaki? -> approval chahiye? -> chalao -> audit log likho.
// Koi bhi tool registry ke bina nahi chalta. Registry na padh paayein to sab band (surakshit default).

import type { Env } from "../env";
import type { SupabaseClient } from "../supabase";

export const GATEWAY_OUTCOMES = ["ok", "error", "disabled", "forbidden_role", "daily_cap", "approval_required", "unknown_tool"] as const;
export type GatewayOutcome = (typeof GATEWAY_OUTCOMES)[number];

export interface RegistryRow {
  name: string;
  enabled: boolean;
  roles: string[];
  daily_cap_per_user: number;
  needs_approval: boolean;
  cost_units: number;
}

export type ToolHandler = (args: Record<string, unknown>, env: Env) => Promise<unknown>;

export interface GatewayCall {
  userId: string;
  role: string;
  tool: string;
  args: Record<string, unknown>;
}

export type GatewayResult =
  | { ok: true; data: unknown }
  | { ok: false; outcome: GatewayOutcome; message: string };

const REGISTRY_TTL_MS = 60_000;
let registryCache: { at: number; rows: RegistryRow[] } | null = null;

export function clearRegistryCache(): void {
  registryCache = null;
}

async function loadRegistry(db: SupabaseClient): Promise<RegistryRow[]> {
  const now = Date.now();
  if (registryCache !== null && now - registryCache.at < REGISTRY_TTL_MS) return registryCache.rows;
  const rows = await db.select<RegistryRow>(
    "tool_registry",
    "select=name,enabled,roles,daily_cap_per_user,needs_approval,cost_units",
  );
  registryCache = { at: now, rows };
  return rows;
}

function dayKey(now: Date): string {
  return now.toISOString().slice(0, 10);
}

// Roz ka counter KV mein. Do din ka TTL, taaki purane apne aap ghul jaayein.
async function usedToday(env: Env, userId: string, tool: string, now: Date): Promise<number> {
  const raw = await env.STATE.get(`toolcap:${dayKey(now)}:${userId}:${tool}`);
  const n = raw === null ? 0 : Number(raw);
  return Number.isFinite(n) ? n : 0;
}

async function bumpToday(env: Env, userId: string, tool: string, now: Date, current: number): Promise<void> {
  await env.STATE.put(`toolcap:${dayKey(now)}:${userId}:${tool}`, String(current + 1), { expirationTtl: 2 * 24 * 60 * 60 });
}

async function audit(
  db: SupabaseClient,
  row: { userId: string; role: string; tool: string; outcome: GatewayOutcome; errorCode?: string; durationMs?: number },
): Promise<void> {
  try {
    await db.insert("tool_audit_log", {
      user_id: row.userId,
      role: row.role,
      tool: row.tool,
      outcome: row.outcome,
      error_code: row.errorCode ?? null,
      duration_ms: row.durationMs ?? null,
    });
  } catch {
    // Audit likh na paaye to bhi jawab do. Galti console mein dikhegi.
    console.error(JSON.stringify({ event: "tool_audit_failed", tool: row.tool }));
  }
}

export async function runTool(
  call: GatewayCall,
  deps: { db: SupabaseClient; env: Env; handlers: Record<string, ToolHandler>; now?: Date },
): Promise<GatewayResult> {
  const { db, env, handlers } = deps;
  const now = deps.now ?? new Date();
  const started = Date.now();

  let rows: RegistryRow[];
  try {
    rows = await loadRegistry(db);
  } catch {
    console.error(JSON.stringify({ event: "tool_registry_load_failed" }));
    return { ok: false, outcome: "disabled", message: "यह सुविधा अभी उपलब्ध नहीं है।" };
  }

  const row = rows.find((r) => r.name === call.tool);
  const handler = handlers[call.tool];
  if (!row || !handler) {
    await audit(db, { ...call, outcome: "unknown_tool" });
    return { ok: false, outcome: "unknown_tool", message: "यह टूल नहीं मिला।" };
  }
  if (!row.enabled) {
    await audit(db, { ...call, outcome: "disabled" });
    return { ok: false, outcome: "disabled", message: "यह सुविधा अभी बंद है।" };
  }
  if (!row.roles.includes(call.role)) {
    await audit(db, { ...call, outcome: "forbidden_role" });
    return { ok: false, outcome: "forbidden_role", message: "यह सुविधा आपके रोल में उपलब्ध नहीं है।" };
  }

  const used = await usedToday(env, call.userId, call.tool, now);
  if (used >= row.daily_cap_per_user) {
    await audit(db, { ...call, outcome: "daily_cap" });
    return { ok: false, outcome: "daily_cap", message: "आज की सीमा पूरी हो गई। कल फिर कोशिश करें।" };
  }

  if (row.needs_approval) {
    // Abhi koi tool approval wala nahi hai. Jab hoga, yahan user ki haan ka wait hoga.
    await audit(db, { ...call, outcome: "approval_required" });
    return { ok: false, outcome: "approval_required", message: "इस काम के लिए आपकी मंज़ूरी चाहिए।" };
  }

  try {
    const data = await handler(call.args, env);
    await bumpToday(env, call.userId, call.tool, now, used);
    await audit(db, { ...call, outcome: "ok", durationMs: Date.now() - started });
    return { ok: true, data };
  } catch (err) {
    const code = err instanceof Error ? err.name : "unknown";
    await audit(db, { ...call, outcome: "error", errorCode: code, durationMs: Date.now() - started });
    return { ok: false, outcome: "error", message: "अभी जानकारी नहीं मिल पा रही। थोड़ी देर बाद कोशिश करें।" };
  }
}
