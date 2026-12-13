// Sthamly worker: Cloudflare Workers AI se seedha text jawab (binding, koi key nahi).
// Groq ki key kharab ya limit par ho to planner jaise chhote kaam yahi sambhalta hai.

import type { Env } from "../env";

const CF_TEXT_MODEL = "@cf/meta/llama-3.3-70b-instruct-fp8-fast";
type AiRun = { run: (model: string, input: unknown) => Promise<unknown> };

export async function askWorkersAiText(
  env: Env,
  opts: { system: string; user: string; maxTokens: number },
): Promise<string> {
  const ai = (env as Env & { AI?: AiRun }).AI;
  if (!ai) throw new Error("workers_ai_missing");
  const out = (await ai.run(CF_TEXT_MODEL, {
    messages: [
      { role: "system", content: opts.system },
      { role: "user", content: opts.user },
    ],
    max_tokens: opts.maxTokens,
  })) as { response?: unknown } | null;
  const text = typeof out?.response === "string" ? out.response.trim() : "";
  if (text.length === 0) throw new Error("workers_ai_empty");
  return text;
}
