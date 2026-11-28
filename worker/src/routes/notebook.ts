// Sthamly AI worker: meri notebook (notes). Routes:
//   GET    /api/notebook        -> apne notes (naye pehle, 200 tak)
//   POST   /api/notebook        -> naya note { title?, body? }
//   PATCH  /api/notebook/:id    -> note badlo { title?, body? }
//   DELETE /api/notebook/:id    -> note hatao
// Sirf login user. Har query user_id se filter hoti hai, taaki doosre ka note kabhi na chhoo sakein.
// Feature 'notebook' band ho to sab routes par seedha "उपलब्ध नहीं" jaata hai (rollback ke liye).

import { authenticate } from "../auth";
import { loadConfig, type Env } from "../env";
import { ApiError, toErrorResponse } from "../errors";
import { featuresFor } from "../features";
import { createSupabase, type SupabaseClient } from "../supabase";

const TABLE = "notebook_notes";
const ID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const PATH_RE = /^\/api\/notebook(?:\/([^/]+))?$/;
const MAX_TITLE = 200;
const MAX_BODY = 50_000;
const LIST_LIMIT = 200;
const MAX_REQUEST_BYTES = MAX_BODY + 4096;

export interface NoteRow {
  id: string;
  title: string;
  body: string;
  created_at: string;
  updated_at: string;
}

function invalid(message?: string): ApiError {
  return new ApiError("invalid_request", message);
}

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" },
  });
}

async function readFields(request: Request): Promise<Record<string, unknown>> {
  const contentType = request.headers.get("Content-Type") ?? "";
  if (!contentType.toLowerCase().startsWith("application/json")) throw invalid();

  const raw = await request.text();
  if (new TextEncoder().encode(raw).byteLength > MAX_REQUEST_BYTES) {
    throw invalid("नोट बहुत बड़ा है।");
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw invalid();
  }
  if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) throw invalid();
  return parsed as Record<string, unknown>;
}

// Client se aaya title/body check karke saaf karta hai. Partial = PATCH (sirf jo diya gaya).
function cleanFields(input: Record<string, unknown>, partial: boolean): Record<string, string> {
  const out: Record<string, string> = {};

  if (input.title !== undefined) {
    if (typeof input.title !== "string") throw invalid();
    const title = input.title.trim();
    if (title.length > MAX_TITLE) throw invalid("शीर्षक बहुत लंबा है।");
    out.title = title;
  }

  if (input.body !== undefined) {
    if (typeof input.body !== "string") throw invalid();
    if (input.body.length > MAX_BODY) throw invalid("नोट बहुत लंबा है।");
    out.body = input.body;
  }

  if (partial && Object.keys(out).length === 0) throw invalid();
  if (!partial) {
    if (out.title === undefined) out.title = "";
    if (out.body === undefined) out.body = "";
  }
  return out;
}

async function listNotes(db: SupabaseClient, userId: string): Promise<NoteRow[]> {
  const query =
    `select=id,title,body,created_at,updated_at` +
    `&user_id=eq.${userId}&order=updated_at.desc&limit=${LIST_LIMIT}`;
  return db.select<NoteRow>(TABLE, query);
}

export async function handleNotebook(request: Request, env: Env): Promise<Response> {
  const traceId = crypto.randomUUID();
  try {
    loadConfig(env);
    const user = await authenticate(request, env);
    const db = createSupabase(env);

    const features = await featuresFor(db, user.id);
    if (!features.notebook) {
      throw invalid("यह सुविधा अभी उपलब्ध नहीं है।");
    }

    const match = PATH_RE.exec(new URL(request.url).pathname);
    if (!match) throw invalid();
    const id = match[1] ?? null;
    if (id !== null && !ID_RE.test(id)) throw invalid();

    if (id === null && request.method === "GET") {
      return json({ notes: await listNotes(db, user.id) });
    }

    if (id === null && request.method === "POST") {
      const fields = cleanFields(await readFields(request), false);
      const rows = await db.insert<NoteRow>(TABLE, { user_id: user.id, ...fields });
      const note = rows[0];
      if (!note) throw invalid();
      return json({ note }, 201);
    }

    if (id !== null && request.method === "PATCH") {
      const fields = cleanFields(await readFields(request), true);
      const rows = await db.update<NoteRow>(
        TABLE,
        `id=eq.${id}&user_id=eq.${user.id}`,
        { ...fields, updated_at: new Date().toISOString() },
      );
      const note = rows[0];
      if (!note) throw invalid("नोट नहीं मिला।");
      return json({ note });
    }

    if (id !== null && request.method === "DELETE") {
      const rows = await db.delete<NoteRow>(TABLE, `id=eq.${id}&user_id=eq.${user.id}`);
      if (rows.length === 0) throw invalid("नोट नहीं मिला।");
      return new Response(null, { status: 204, headers: { "Cache-Control": "no-store" } });
    }

    throw invalid();
  } catch (err) {
    return toErrorResponse(err, traceId);
  }
}