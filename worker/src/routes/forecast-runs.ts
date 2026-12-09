// Sthamly Worker: anumaan ke saved runs. Member login zaroori.
// GET   /api/forecast/runs          saved runs, naye pehle, har run ki galti (%) ke saath
// POST  /api/forecast/runs          { label?, method, predicted: number[] } naya run save
// PATCH /api/forecast/runs/:id      { actual: number[] } asli aankde bharna

import { authenticate } from "../auth";
import type { Env } from "../env";
import { ApiError, toErrorResponse } from "../errors";
import { averageMape, mapePct, parseActual, parseCreateRun } from "../forecast-runs";
import { createSupabase } from "../supabase";
import { isUuid } from "../share";

interface RunRow {
  id: string;
  label: string;
  method: string;
  predicted: number[];
  actual: number[] | null;
  created_at: string;
}

function json(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json; charset=utf-8" },
  });
}

function view(r: RunRow) {
  const mape = r.actual === null ? null : mapePct(r.predicted, r.actual);
  return {
    id: r.id,
    label: r.label,
    method: r.method,
    predicted: r.predicted,
    actual: r.actual,
    created_at: r.created_at,
    mape_pct: mape,
  };
}

export async function handleForecastRuns(request: Request, env: Env): Promise<Response> {
  const traceId = crypto.randomUUID();
  try {
    const user = await authenticate(request, env);
    const db = createSupabase(env);
    const { pathname } = new URL(request.url);
    const method = request.method;

    if (pathname === "/api/forecast/runs") {
      if (method === "GET") {
        const rows = await db.select<RunRow>(
          "forecast_runs",
          `user_id=eq.${user.id}&select=id,label,method,predicted,actual,created_at&order=created_at.desc&limit=50`,
        );
        const runs = rows.map(view);
        return json(200, { runs, average_mape_pct: averageMape(runs.map((r) => r.mape_pct)) });
      }
      if (method === "POST") {
        const body = await request.json().catch(() => null);
        const parsed = parseCreateRun(body);
        if (!parsed.ok) throw new ApiError("invalid_request", parsed.message);
        const rows = await db.insert<RunRow>("forecast_runs", {
          user_id: user.id,
          label: parsed.value.label,
          method: parsed.value.method,
          predicted: parsed.value.predicted,
        });
        const row = rows[0];
        if (!row) throw new ApiError("internal");
        return json(201, { run: view(row) });
      }
      throw new ApiError("invalid_request", "Sirf GET ya POST allowed hai.");
    }

    const m = pathname.match(/^\/api\/forecast\/runs\/([^/]+)$/);
    if (m && method === "PATCH") {
      const id = m[1] ?? "";
      if (!isUuid(id)) throw new ApiError("invalid_request", "run ID sahi nahi.");
      const existing = await db.select<RunRow>(
        "forecast_runs",
        `id=eq.${id}&user_id=eq.${user.id}&select=id,label,method,predicted,actual,created_at`,
      );
      const row = existing[0];
      if (!row) throw new ApiError("invalid_request", "ye run nahi mila.");
      const body = await request.json().catch(() => null);
      const parsed = parseActual(body, row.predicted.length);
      if (!parsed.ok) throw new ApiError("invalid_request", parsed.message);
      const updated = await db.update<RunRow>(
        "forecast_runs",
        `id=eq.${id}&user_id=eq.${user.id}`,
        { actual: parsed.value, scored_at: new Date().toISOString() },
      );
      const out = updated[0] ?? { ...row, actual: parsed.value };
      return json(200, { run: view(out) });
    }

    throw new ApiError("invalid_request", "Endpoint nahi mila.");
  } catch (err) {
    return toErrorResponse(err, traceId);
  }
}
