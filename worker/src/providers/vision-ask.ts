// Sthamly AI Worker: tasveer par sawal. Pehle Cloudflare Workers AI vision, fail ho to OpenRouter free vision.
// Gemini ka istemaal nahi. Raw provider error, prompt aur image kabhi log ya client tak nahi jaate.

import type { Env } from "../env";
import type { InputImage } from "./image-types";
import { askImageWithCloudflare, CF_VISION_MODEL } from "./cf-vision";
import { askImageWithOpenRouter } from "./openrouter-vision";

const MAX_ANSWER_CHARS = 4000;

export interface ImageAnswer {
  text: string;
  provider: "cloudflare" | "openrouter";
  model: string;
}

export async function askImageAnswer(
  env: Env,
  opts: { question: string; image: InputImage; signal: AbortSignal },
): Promise<ImageAnswer> {
  try {
    const text = await askImageWithCloudflare(env, { question: opts.question, image: opts.image });
    return {
      text: Array.from(text).slice(0, MAX_ANSWER_CHARS).join(""),
      provider: "cloudflare",
      model: CF_VISION_MODEL,
    };
  } catch (err) {
    // Client ne band kiya to fallback nahi.
    if (opts.signal.aborted) throw err;
    console.error(
      JSON.stringify({ event: "vision_cloudflare_failed", error: err instanceof Error ? err.name : "unknown" }),
    );
  }

  const answer = await askImageWithOpenRouter(env, { question: opts.question, image: opts.image });
  return { text: answer.text, provider: "openrouter", model: answer.model };
}
