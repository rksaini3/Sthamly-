// Sthamly AI Worker: /api/schedules
//   GET    /api/schedules        meri shedule ki suchi
//   POST   /api/schedules        naya shedule { prompt, run_at }
//   DELETE /api/schedules/:id    pending shedule radd karein
// Sirf login user. 'schedule' feature flag band ho to 404 jaisa jawab.

import { authenticate } from "../auth";
import { loadConfig, type Env } from "../env";
import { ApiError, toErrorResponse } from "../errors";
import { featuresFor } from "../features";
import {
  cancelSchedule,
  createSchedule,
  listSchedules,
  validateScheduleInput,
} from "../schedules";
import { createSupabase } from "../supabase";

const PATH_RE = /^\/api\/schedules(?:\/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}))?$/i;

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" },
  });
}

async function readBody(request: Request): Promise<Record<string, unknown>> {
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

export async function handleSchedules(request: Request, env: Env): Promise<Response> {
  const traceId = crypto.randomUUID();
  try {
    loadConfig(env);
    const user = await authenticate(request, env);
    const db = createSupabase(env);

    const features = await featuresFor(db, user.id);
    if (!features.schedule) throw new ApiError("invalid_request", "रास्ता नहीं मिला।");

    const match = PATH_RE.exec(new URL(request.url).pathname);
    if (!match) throw new ApiError("invalid_request", "रास्ता नहीं मिला।");
    const id = match[1] ?? null;

    if (id === null && request.method === "GET") {
      return json({ schedules: await listSchedules(db, user.id) });
    }

    if (id === null && request.method === "POST") {
      const body = await readBody(request);
      const input = validateScheduleInput(
        { prompt: body.prompt, run_at: body.run_at },
        Date.now(),
      );
      const row = await createSchedule(db, user.id, input);
      return json({ schedule: row }, 201);
    }

    if (id !== null && request.method === "DELETE") {
      const row = await cancelSchedule(db, user.id, id);
      return json({ schedule: row });
    }

    throw new ApiError("invalid_request", "रास्ता नहीं मिला।");
  } catch (err) {
    return toErrorResponse(err, traceId);
  }
}
