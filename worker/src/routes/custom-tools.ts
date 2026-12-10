// Sthamly worker: user ke apne custom tools. Routes:
//   GET    /api/custom-tools              -> apne tools (naye pehle)
//   POST   /api/custom-tools              -> naya tool { name, fields: [{label}], rule }
//   DELETE /api/custom-tools/:id          -> tool hatao
//   POST   /api/custom-tools/:id/run      -> { inputs: string[] } -> AI ka jawab (5 credits, fail par wapas)
// Sirf login user. Har query user_id se filter hoti hai.

import { authenticate } from "../auth";
import { askGroqText } from "../providers/groq-text";
import type { Env } from "../env";
import { ApiError, toErrorResponse } from "../errors";
import { createSupabase, type SupabaseClient } from "../supabase";
import { grantTopupCredits, spendCredits } from "../credits";

const TABLE = "custom_tools";
const ID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const PATH_RE = /^\/api\/custom-tools(?:\/([^/]+))?(\/run)?$/;
const MAX_NAME = 60;
const MAX_RULE = 1000;
const MAX_FIELDS = 6;
const MAX_FIELD_LABEL = 40;
const MAX_INPUT = 1000;
const MAX_REQUEST_BYTES = 16 * 1024;
export const CUSTOM_TOOL_CREDITS = 5;
// Abhi sab users ke liye 1 मुफ़्त tool. प्लान के हिसाब से ज़्यादा seema baad mein jud sakti hai.
export const FREE_CUSTOM_TOOL_LIMIT = 1;
const MODEL = "openai/gpt-oss-120b";

export interface CustomToolField {
  label: string;
}

export interface CustomToolRow {
  id: string;
  name: string;
  fields: CustomToolField[];
  rule: string;
  created_at: string;
}

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" },
  });
}

function invalid(message: string): ApiError {
  return new ApiError("invalid_request", message);
}

export function parseCreate(raw: unknown): { name: string; fields: CustomToolField[]; rule: string } | string {
  if (typeof raw !== "object" || raw === null) return "सही जानकारी भेजें।";
  const o = raw as Record<string, unknown>;
  const name = typeof o.name === "string" ? o.name.trim() : "";
  if (name.length === 0 || name.length > MAX_NAME) return `टूल का नाम 1 से ${MAX_NAME} अक्षर का हो।`;
  const rule = typeof o.rule === "string" ? o.rule.trim() : "";
  if (rule.length === 0 || rule.length > MAX_RULE) return `AI का नियम 1 से ${MAX_RULE} अक्षर का हो।`;
  if (!Array.isArray(o.fields) || o.fields.length === 0 || o.fields.length > MAX_FIELDS) {
    return `इनपुट 1 से ${MAX_FIELDS} तक हों।`;
  }
  const fields: CustomToolField[] = [];
  for (const f of o.fields) {
    const label = typeof f === "object" && f !== null && typeof (f as { label?: unknown }).label === "string"
      ? ((f as { label: string }).label).trim()
      : "";
    if (label.length === 0 || label.length > MAX_FIELD_LABEL) return `हर इनपुट का नाम 1 से ${MAX_FIELD_LABEL} अक्षर का हो।`;
    fields.push({ label });
  }
  return { name, fields, rule };
}

export function parseInputs(raw: unknown, fieldCount: number): string[] | string {
  if (typeof raw !== "object" || raw === null) return "इनपुट भेजें।";
  const inputs = (raw as { inputs?: unknown }).inputs;
  if (!Array.isArray(inputs) || inputs.length !== fieldCount) return "सभी इनपुट भरें।";
  const out: string[] = [];
  for (const v of inputs) {
    if (typeof v !== "string") return "इनपुट सिर्फ़ लिखा हुआ हो।";
    const t = v.trim();
    if (t.length > MAX_INPUT) return `हर इनपुट ${MAX_INPUT} अक्षर से कम हो।`;
    out.push(t);
  }
  return out;
}

export function buildRunMessage(fields: CustomToolField[], inputs: string[]): string {
  return fields.map((f, i) => `${f.label}: ${inputs[i] ?? ""}`).join("\n");
}

function view(row: CustomToolRow) {
  return { id: row.id, name: row.name, fields: row.fields, rule: row.rule, created_at: row.created_at };
}

async function readJson(request: Request): Promise<unknown> {
  const len = Number(request.headers.get("content-length") ?? "0");
  if (len > MAX_REQUEST_BYTES) throw invalid("अनुरोध बहुत बड़ा है।");
  return request.json().catch(() => null);
}

export async function handleCustomTools(request: Request, env: Env): Promise<Response> {
  const traceId = crypto.randomUUID();
  try {
    const user = await authenticate(request, env);
    const db: SupabaseClient = createSupabase(env);
    const { pathname } = new URL(request.url);
    const match = PATH_RE.exec(pathname);
    if (!match) throw new ApiError("invalid_request", "रास्ता सही नहीं है।");
    const id = match[1];
    const isRun = match[2] === "/run";
    const method = request.method;

    if (id === undefined) {
      if (method === "GET") {
        const rows = await db.select<CustomToolRow>(
          TABLE,
          `user_id=eq.${user.id}&select=id,name,fields,rule,created_at&order=created_at.desc&limit=50`,
        );
        return json({ tools: rows.map(view) });
      }
      if (method === "POST") {
        const parsed = parseCreate(await readJson(request));
        if (typeof parsed === "string") throw invalid(parsed);
        const count = await db.select<{ id: string }>(TABLE, `user_id=eq.${user.id}&select=id`);
        if (count.length >= FREE_CUSTOM_TOOL_LIMIT) {
          throw invalid("आपका टूल की सीमा पूरी हो गई है। ज़्यादा टूल के लिए प्लान लें।");
        }
        const rows = await db.insert<CustomToolRow>(TABLE, {
          user_id: user.id,
          name: parsed.name,
          fields: parsed.fields,
          rule: parsed.rule,
        });
        const row = rows[0];
        if (!row) throw new ApiError("internal");
        return json({ tool: view(row) }, 201);
      }
      throw invalid("Sirf GET ya POST allowed hai.");
    }

    if (!ID_RE.test(id)) throw invalid("टूल का ID सही नहीं है।");
    const found = await db.select<CustomToolRow>(
      TABLE,
      `id=eq.${id}&user_id=eq.${user.id}&select=id,name,fields,rule,created_at`,
    );
    const row = found[0];
    if (!row) throw invalid("ये टूल नहीं मिला।");

    if (method === "DELETE" && !isRun) {
      await db.delete(TABLE, `id=eq.${id}&user_id=eq.${user.id}`);
      return json({ ok: true });
    }

    if (method === "POST" && isRun) {
      const inputs = parseInputs(await readJson(request), row.fields.length);
      if (typeof inputs === "string") throw invalid(inputs);
      const paid = await spendCredits(db, user.id, CUSTOM_TOOL_CREDITS, `custom_tool:${traceId}`);
      if (!paid) throw new ApiError("credits_exhausted");
      try {
        const output = await askGroqText(env, {
          model: MODEL,
          system: `${row.rule}\nजवाब उसी भाषा में दो जिसमें इनपुट है। सिर्फ़ काम का जवाब दो।`,
          user: buildRunMessage(row.fields, inputs),
          maxTokens: 900,
          signal: AbortSignal.timeout(60_000),
        });
        const text = output.trim();
        if (text.length === 0) throw new Error("empty");
        return json({ output: text });
      } catch {
        await grantTopupCredits(db, user.id, CUSTOM_TOOL_CREDITS, `custom_tool_refund:${traceId}`);
        throw new ApiError("internal");
      }
    }

    throw invalid("ये काम इस रास्ते पर नहीं होता।");
  } catch (err) {
    return toErrorResponse(err, traceId);
  }
}
