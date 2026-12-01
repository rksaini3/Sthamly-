// Sthamly AI Worker: शेड्यूल (baad ke liye sawaal). Table: sthamly_v3.scheduled_tasks (migration 0007).
// User ek sawaal aur samay deta hai. Cron (har 15 minute) samay aane par jawab banata hai,
// chat mein save karta hai, aur ek chat ke barabar credit katta hai.
// Yahan HTTP nahi hai: route routes/schedules.ts par hai.

import { assertBudget } from "./budget";
import type { Config, Env } from "./env";
import { ApiError } from "./errors";
import { getBalance, spendCredits, CREDITS_CHAT } from "./credits";
import { loadUserContext } from "./plan";
import { routeChat } from "./providers/router";
import { sendPushToUser } from "./push";
import type { SupabaseClient } from "./supabase";

export const MAX_PROMPT_CHARS = 500;
// Kam se kam itna aage ka samay hona chahiye (warna cron se pehle hi nikal jaayega).
export const MIN_LEAD_MS = 5 * 60 * 1000;
// Zyada door ka samay nahi.
export const MAX_AHEAD_MS = 30 * 24 * 60 * 60 * 1000;
// Ek user ke ek saath kitne pending kaam.
export const MAX_PENDING_PER_USER = 10;
// Ek cron run mein kitne kaam.
export const DUE_BATCH = 20;
const REPLY_MAX_TOKENS = 700;
const TITLE_CHARS = 60;

const SYSTEM_PROMPT =
  "आप Sthamly हैं, छोटे दुकानदारों के सहायक। छोटा, साफ़ और सीधा जवाब दें। जो न पता हो, साफ़ कहें।";

export type ScheduleStatus = "pending" | "running" | "done" | "failed" | "cancelled";

export interface ScheduleRow {
  id: string;
  user_id: string;
  prompt: string;
  run_at: string;
  status: ScheduleStatus;
  conversation_id: string | null;
  error_code: string | null;
  created_at: string;
  completed_at: string | null;
}

function invalid(message: string): ApiError {
  return new ApiError("invalid_request", message);
}

// Input ki jaanch. Sahi ho to saaf prompt aur Date deta hai, warna ApiError.
// `now` bahar se aata hai taaki test aasaan rahe.
export function validateScheduleInput(
  input: { prompt?: unknown; run_at?: unknown },
  now: number,
): { prompt: string; runAt: Date } {
  if (typeof input.prompt !== "string") throw invalid("सवाल लिखें।");
  const prompt = input.prompt.trim();
  if (prompt.length === 0) throw invalid("सवाल खाली नहीं हो सकता।");
  if (Array.from(prompt).length > MAX_PROMPT_CHARS) {
    throw invalid(`सवाल ${MAX_PROMPT_CHARS} अक्षरों से छोटा रखें।`);
  }

  if (typeof input.run_at !== "string") throw invalid("समय चुनें।");
  const runAt = new Date(input.run_at);
  const when = runAt.getTime();
  if (!Number.isFinite(when)) throw invalid("समय सही नहीं है।");
  if (when < now + MIN_LEAD_MS) throw invalid("समय कम से कम 5 मिनट बाद का होना चाहिए।");
  if (when > now + MAX_AHEAD_MS) throw invalid("समय 30 दिन से ज़्यादा दूर नहीं हो सकता।");

  return { prompt, runAt };
}

export async function createSchedule(
  db: SupabaseClient,
  userId: string,
  input: { prompt: string; runAt: Date },
): Promise<ScheduleRow> {
  const pending = await db.select<{ id: string }>(
    "scheduled_tasks",
    `user_id=eq.${userId}&status=eq.pending&select=id`,
  );
  if (pending.length >= MAX_PENDING_PER_USER) {
    throw invalid(`एक समय में ${MAX_PENDING_PER_USER} से ज़्यादा शेड्यूल नहीं हो सकते।`);
  }

  const rows = await db.insert<ScheduleRow>("scheduled_tasks", {
    user_id: userId,
    prompt: input.prompt,
    run_at: input.runAt.toISOString(),
    status: "pending",
  });
  const row = rows[0];
  if (!row) throw new ApiError("internal");
  return row;
}

export async function listSchedules(db: SupabaseClient, userId: string): Promise<ScheduleRow[]> {
  return db.select<ScheduleRow>(
    "scheduled_tasks",
    `user_id=eq.${userId}&order=run_at.desc&limit=50&select=id,user_id,prompt,run_at,status,conversation_id,error_code,created_at,completed_at`,
  );
}

// Sirf 'pending' kaam radd ho sakta hai. Chal chuka ya ho chuka kaam nahi.
export async function cancelSchedule(
  db: SupabaseClient,
  userId: string,
  id: string,
): Promise<ScheduleRow> {
  const rows = await db.update<ScheduleRow>(
    "scheduled_tasks",
    `id=eq.${id}&user_id=eq.${userId}&status=eq.pending`,
    { status: "cancelled", completed_at: new Date().toISOString() },
  );
  const row = rows[0];
  if (!row) throw invalid("यह शेड्यूल रद्द नहीं हो सकता।");
  return row;
}

// Ek jawab banata hai: budget, model, aur poora stream ikattha karta hai.
async function generateReply(
  env: Env,
  config: Config,
  db: SupabaseClient,
  userId: string,
  prompt: string,
  signal: AbortSignal,
): Promise<{ reply: string; provider: string; model: string; inputTokens: number; outputTokens: number; finish: string }> {
  const ctx = await loadUserContext(db, { id: userId, email: null, phone: null });
  const budget = await assertBudget(env, db, config, {
    feature: "chat",
    isFreePlan: ctx.plan.plan === "free",
  });

  const routed = await routeChat(env, db, {
    planName: ctx.plan.plan,
    budget,
    hindi: ctx.language !== "en",
    preferTier: "standard",
    request: {
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        { role: "user", content: prompt },
      ],
      maxOutputTokens: REPLY_MAX_TOKENS,
      signal,
    },
  });

  let reply = "";
  let finish = "stop";
  let inputTokens = 0;
  let outputTokens = 0;
  for await (const chunk of routed.stream) {
    if (chunk.type === "text") {
      reply += chunk.text;
    } else {
      finish = chunk.finishReason;
      inputTokens = chunk.inputTokens;
      outputTokens = chunk.outputTokens;
    }
  }
  return {
    reply: reply.trim(),
    provider: routed.provider,
    model: routed.model,
    inputTokens,
    outputTokens,
    finish,
  };
}

// Jawab ko naye chat mein save karta hai (user sawaal + assistant jawab), jaise chat route karta hai.
async function saveAsConversation(
  db: SupabaseClient,
  userId: string,
  taskId: string,
  prompt: string,
  g: { reply: string; provider: string; model: string; inputTokens: number; outputTokens: number; finish: string },
): Promise<string> {
  const title = Array.from(prompt).slice(0, TITLE_CHARS).join("");
  const convs = await db.insert<{ id: string }>("conversations", { user_id: userId, title });
  const conv = convs[0];
  if (!conv) throw new ApiError("internal");

  await db.insert("messages", [
    {
      conversation_id: conv.id,
      role: "user",
      content: prompt,
      provider: null,
      model: null,
      input_tokens: 0,
      output_tokens: 0,
      finish_reason: null,
      request_id: taskId,
    },
    {
      conversation_id: conv.id,
      role: "assistant",
      content: g.reply,
      provider: g.provider,
      model: g.model,
      input_tokens: g.inputTokens,
      output_tokens: g.outputTokens,
      finish_reason: g.finish,
      request_id: taskId,
    },
  ]);
  return conv.id;
}

// Cron se chalta hai. Samay aa chuke kaam ek-ek karke lete hain (claim), taaki do run ek hi kaam na karein.
export async function runDueSchedules(env: Env, config: Config, db: SupabaseClient): Promise<number> {
  const nowIso = new Date().toISOString();
  const due = await db.select<ScheduleRow>(
    "scheduled_tasks",
    `status=eq.pending&run_at=lte.${encodeURIComponent(nowIso)}&order=run_at.asc&limit=${DUE_BATCH}&select=id,user_id,prompt,run_at,status,conversation_id,error_code,created_at,completed_at`,
  );

  let done = 0;
  for (const task of due) {
    // Claim: sirf tab badlo jab abhi bhi pending ho.
    const claimed = await db.update<ScheduleRow>(
      "scheduled_tasks",
      `id=eq.${task.id}&status=eq.pending`,
      { status: "running" },
    );
    if (claimed.length === 0) continue;

    try {
      const balance = await getBalance(db, task.user_id);
      if (balance === null || balance.total < CREDITS_CHAT) {
        await finish(db, task.id, "failed", null, "credits_exhausted");
        continue;
      }

      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 60_000);
      let gen;
      try {
        gen = await generateReply(env, config, db, task.user_id, task.prompt, controller.signal);
      } finally {
        clearTimeout(timer);
      }

      if (gen.reply.length === 0) {
        await finish(db, task.id, "failed", null, "empty_reply");
        continue;
      }

      const conversationId = await saveAsConversation(db, task.user_id, task.id, task.prompt, gen);
      const spent = await spendCredits(db, task.user_id, CREDITS_CHAT, `schedule:${task.id}`);
      if (!spent) {
        console.error(JSON.stringify({ event: "schedule_credit_short", task_id: task.id }));
      }
      await finish(db, task.id, "done", conversationId, null);
      await sendPushToUser(env, db, task.user_id, {
        title: "Sthamly",
        body: "आपका रिमाइंडर तैयार है। खोलने के लिए दबाएँ।",
        url: conversationId ? `/chat/${conversationId}` : "/chat",
      });
      done += 1;
    } catch (err) {
      const code = err instanceof ApiError ? err.code : "internal";
      console.error(JSON.stringify({ event: "schedule_run_failed", task_id: task.id, code }));
      await finish(db, task.id, "failed", null, code);
    }
  }
  return done;
}

async function finish(
  db: SupabaseClient,
  id: string,
  status: "done" | "failed",
  conversationId: string | null,
  errorCode: string | null,
): Promise<void> {
  await db.update("scheduled_tasks", `id=eq.${id}`, {
    status,
    conversation_id: conversationId,
    error_code: errorCode,
    completed_at: new Date().toISOString(),
  });
}
