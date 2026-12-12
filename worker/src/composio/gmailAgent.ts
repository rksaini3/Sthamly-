// Sthamly worker: Gmail ke chat-kaam. Model tool chunta hai (email bhejna ya padhna), lekin email BHEJNE se pehle
// user ki pushti chahiye: draft KV mein rakha jaata hai (10 min, ek hi baar), aur /api/apps/actions/confirm par bhejta hai.

import type { Env } from "../env";

export const GMAIL_CREDITS = 5;
export const PENDING_TTL_S = 600;
export const GMAIL_MODEL = "openai/gpt-oss-120b";
const GROQ_URL = "https://api.groq.com/openai/v1/chat/completions";
const TIMEOUT_MS = 15000;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const SUBJECT_MAX = 200;
const BODY_MAX = 5000;

export const GMAIL_TOOL_DEFS = [
  {
    type: "function",
    function: {
      name: "send_email",
      description: "User ne email bhejne ko kaha ho to draft banao. Ye email turant nahi jaata, user pushti karega.",
      parameters: {
        type: "object",
        properties: {
          to: { type: "string", description: "Prapak ka email pata" },
          subject: { type: "string" },
          body: { type: "string", description: "Email ka poora text, us bhasha mein jo user ne maangi" },
        },
        required: ["to", "subject", "body"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "fetch_emails",
      description: "User ke Gmail se email padho. Query Gmail search jaisi ho sakti hai (jaise 'is:unread').",
      parameters: {
        type: "object",
        properties: {
          query: { type: "string" },
          max_results: { type: "integer", description: "1 se 10" },
        },
      },
    },
  },
] as const;

export interface PendingEmail {
  userId: string;
  to: string;
  subject: string;
  body: string;
}

export function validEmailArgs(args: unknown, userId: string): PendingEmail | null {
  if (typeof args !== "object" || args === null) return null;
  const { to, subject, body } = args as Record<string, unknown>;
  if (typeof to !== "string" || typeof subject !== "string" || typeof body !== "string") return null;
  const t = to.trim();
  if (!EMAIL_RE.test(t) || t.length > 254) return null;
  if (subject.trim().length === 0 || subject.length > SUBJECT_MAX) return null;
  if (body.trim().length === 0 || body.length > BODY_MAX) return null;
  return { userId, to: t, subject: subject.trim(), body };
}

export interface ModelDecision {
  content: string | null;
  toolName: string | null;
  toolArgs: unknown;
}

// Cloudflare Workers AI (binding, koi key nahi). Groq ki key kharab ho to yahi backup chalta hai.
const CF_TOOL_MODEL = "@cf/meta/llama-3.3-70b-instruct-fp8-fast";
type AiRun = { run: (model: string, input: unknown) => Promise<unknown> };

export async function askWorkersAiWithTools(
  env: Env,
  messages: Array<{ role: "system" | "user" | "assistant"; content: string }>,
  tools: readonly unknown[],
): Promise<ModelDecision> {
  const ai = (env as Env & { AI?: AiRun }).AI;
  if (!ai) throw new Error("workers_ai_missing");
  const fns = (tools as Array<{ function?: unknown }>).map((t) => t.function).filter(Boolean);
  const out = (await ai.run(CF_TOOL_MODEL, {
    messages,
    max_tokens: 800,
    ...(fns.length > 0 ? { tools: fns } : {}),
  })) as { response?: string | null; tool_calls?: Array<{ name?: string; arguments?: unknown }> } | null;
  const call = out?.tool_calls?.[0];
  let toolArgs: unknown = call?.arguments ?? null;
  if (typeof toolArgs === "string") {
    try {
      toolArgs = JSON.parse(toolArgs);
    } catch {
      toolArgs = null;
    }
  }
  return {
    content: typeof out?.response === "string" ? out.response : null,
    toolName: typeof call?.name === "string" ? call.name : null,
    toolArgs,
  };
}

// Pehle Groq; Groq fail ho (key kharab, limit, timeout) to Workers AI. Dono fail hon to pehli galti dikhti hai.
export async function askModelWithTools(
  env: Env,
  messages: Array<{ role: "system" | "user" | "assistant"; content: string }>,
  tools: readonly unknown[],
  fetchImpl: typeof fetch = fetch,
  forceTool?: string,
): Promise<ModelDecision> {
  try {
    return await askGroqWithTools(env, messages, tools, fetchImpl, forceTool);
  } catch (first) {
    console.log(JSON.stringify({ event: "groq_tool_call_failed", error: String(first).slice(0, 200) }));
    try {
      return await askWorkersAiWithTools(env, messages, tools);
    } catch {
      throw first;
    }
  }
}

// Non-stream Groq call. Tools diye to tool call parse hota hai; na diye to sirf jawab.
export async function askGroqWithTools(
  env: Env,
  messages: Array<{ role: "system" | "user" | "assistant"; content: string }>,
  tools: readonly unknown[],
  fetchImpl: typeof fetch = fetch,
  forceTool?: string,
): Promise<ModelDecision> {
  const res = await fetchImpl(GROQ_URL, {
    method: "POST",
    headers: { Authorization: `Bearer ${env.GROQ_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model: GMAIL_MODEL,
      messages,
      stream: false,
      max_tokens: 800,
      reasoning_effort: "low",
      ...(tools.length > 0
        ? {
            tools,
            tool_choice: forceTool
              ? { type: "function", function: { name: forceTool } }
              : "auto",
          }
        : {}),
    }),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!res.ok) {
    const detail = (await res.text().catch(() => "")).replace(/\s+/g, " ").slice(0, 120);
    throw new Error(`groq_failed_${res.status} ${detail}`.trim());
  }

  const json = (await res.json().catch(() => null)) as {
    choices?: Array<{ message?: { content?: string | null; tool_calls?: Array<{ function?: { name?: string; arguments?: string } }> } }>;
  } | null;
  const msg = json?.choices?.[0]?.message;
  const call = msg?.tool_calls?.[0]?.function;
  let toolArgs: unknown = null;
  if (call?.arguments) {
    try {
      toolArgs = JSON.parse(call.arguments);
    } catch {
      toolArgs = null;
    }
  }
  return {
    content: typeof msg?.content === "string" ? msg.content : null,
    toolName: typeof call?.name === "string" ? call.name : null,
    toolArgs,
  };
}

export async function storePending(kv: KVNamespace, pending: PendingEmail): Promise<string> {
  const id = crypto.randomUUID();
  await kv.put(`gmail_pending:${id}`, JSON.stringify(pending), { expirationTtl: PENDING_TTL_S });
  return id;
}

// Ek hi baar: padhte hi delete. Dusre user ka draft nahi milta.
export async function takePending(kv: KVNamespace, id: string, userId: string): Promise<PendingEmail | null> {
  const key = `gmail_pending:${id}`;
  const raw = await kv.get(key);
  if (!raw) return null;
  await kv.delete(key);
  try {
    const parsed = JSON.parse(raw) as PendingEmail;
    return parsed.userId === userId ? parsed : null;
  } catch {
    return null;
  }
}
