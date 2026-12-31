// Sthamly AI Worker: "बातचीत का सार" (Conversation Insights).
// POST /api/insights  { conversation_id }  -> { summary, key_points, next_steps, insights }
// Sirf login user ki apni baatcheet. Kuch save nahi hota: jawab seedha user ko jaata hai.
// Private rakhne ke liye prompt mein personal jaankari na likhne ka niyam hai।

import { authenticate } from "./auth";
import { ApiError, toErrorResponse } from "./errors";
import { CREATE_TEXT_MODEL } from "./creators";
import { generateText } from "./providers/create-text";
import { createSupabase } from "./supabase";
import type { Env } from "./env";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const MAX_MESSAGES = 60;
const MAX_PER_MESSAGE = 1500;
const MAX_TRANSCRIPT = 12000;

export interface Insights {
  title: string;
  summary: string;
  key_points: string[];
  next_steps: string[];
  insights: string[];
}

interface MessageRow {
  role: string;
  content: string;
}

const SYSTEM = [
  "तुम Sthamly के सहायक हो। नीचे एक बातचीत है। इसका सार सिर्फ़ JSON में दो:",
  '{"title": "छोटा शीर्षक", "summary": "3 से 4 वाक्य", "key_points": ["मुख्य बात"], "next_steps": ["अगला कदम"], "insights": ["सीख या सुझाव"]}।',
  "नियम: सिर्फ़ बातचीत में दिए तथ्य लिखो। कोई नया दावा, आँकड़ा या जानकारी मत जोड़ो।",
  "नाम, फ़ोन नंबर, ईमेल, पता या किसी की निजी जानकारी मत लिखो।",
  "key_points 3 से 6, next_steps 0 से 5, insights 0 से 3। सिर्फ़ JSON दो, कोई और शब्द नहीं।",
].join("\n");

function transcript(rows: MessageRow[]): string {
  const lines: string[] = [];
  let total = 0;
  for (const r of rows) {
    const who = r.role === "user" ? "आप" : "Sthamly";
    const body = (r.content ?? "").slice(0, MAX_PER_MESSAGE).trim();
    if (body.length === 0) continue;
    const line = `${who}: ${body}`;
    if (total + line.length > MAX_TRANSCRIPT) break;
    lines.push(line);
    total += line.length;
  }
  return lines.join("\n\n");
}

function stringList(v: unknown, max: number): string[] {
  if (!Array.isArray(v)) return [];
  return v
    .filter((x): x is string => typeof x === "string")
    .map((x) => x.trim())
    .filter((x) => x.length > 0)
    .slice(0, max)
    .map((x) => x.slice(0, 300));
}

// Model ka JSON padhta hai। Galat shakl ho to ApiError।
export function parseInsights(raw: string): Insights {
  const cleaned = raw.replace(/```json|```/g, "").trim();
  let data: unknown;
  try {
    data = JSON.parse(cleaned);
  } catch {
    throw new ApiError("internal");
  }
  if (typeof data !== "object" || data === null) throw new ApiError("internal");
  const d = data as Record<string, unknown>;
  const summary = typeof d.summary === "string" ? d.summary.trim().slice(0, 1200) : "";
  if (summary.length === 0) throw new ApiError("internal");
  return {
    title: typeof d.title === "string" && d.title.trim() ? d.title.trim().slice(0, 120) : "बातचीत का सार",
    summary,
    key_points: stringList(d.key_points, 6),
    next_steps: stringList(d.next_steps, 5),
    insights: stringList(d.insights, 3),
  };
}

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" },
  });
}

export async function handleInsights(request: Request, env: Env): Promise<Response> {
  const traceId = crypto.randomUUID();
  try {
    if (request.method !== "POST") throw new ApiError("invalid_request", "रास्ता नहीं मिला।");
    const user = await authenticate(request, env);

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      throw new ApiError("invalid_request", "अनुरोध सही नहीं है।");
    }
    const id = typeof body === "object" && body !== null ? (body as { conversation_id?: unknown }).conversation_id : null;
    if (typeof id !== "string" || !UUID_RE.test(id)) throw new ApiError("invalid_request", "अनुरोध सही नहीं है।");

    const db = createSupabase(env);
    const owned = await db.select<{ id: string }>("conversations", `id=eq.${id}&user_id=eq.${user.id}&select=id`);
    if (owned.length === 0) throw new ApiError("invalid_request", "यह बातचीत नहीं मिली।");

    const rows = await db.select<MessageRow>(
      "messages",
      `conversation_id=eq.${id}&select=role,content&order=created_at.asc&limit=${MAX_MESSAGES}`,
    );
    const text = transcript(rows);
    if (text.length === 0) throw new ApiError("invalid_request", "इस बातचीत में सार बनाने लायक बात नहीं है।");

    const gen = await generateText(env, {
      model: CREATE_TEXT_MODEL,
      system: SYSTEM,
      user: text,
      json: true,
      maxOutputTokens: 1200,
      signal: request.signal,
    });

    return json({ insights: parseInsights(gen.text), request_id: traceId });
  } catch (err) {
    return toErrorResponse(err, traceId);
  }
}
