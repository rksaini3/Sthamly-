// Sthamly AI Worker: tasveer par sawal. Cloudflare vision, fail ho to OpenRouter, fail ho to Gemini.
// Raw provider error, prompt aur image kabhi log ya client tak nahi jaate.

import type { Env } from "../env";
import { ApiError } from "../errors";
import type { InputImage } from "./image-types";
import { askImageWithCloudflare, CF_VISION_MODEL } from "./cf-vision";
import { askImageWithOpenRouter } from "./openrouter-vision";
import { askAboutPdf } from "./gemini-document";
import { geminiFallbackOn } from "./fallback-flags";

const MAX_ANSWER_CHARS = 4000;
const GEMINI_VISION_MODEL = "gemini-2.5-flash";
const SIMPLE_HINDI = "तस्वीर को देखकर सवाल का जवाब सरल हिंदी में दो।\n\n";

export interface ImageAnswer {
  text: string;
  provider: "cloudflare" | "openrouter" | "gemini";
  model: string;
}

function logFallback(from: string, err: unknown): void {
  console.error(
    JSON.stringify({ event: "vision_fallback", from, error: err instanceof Error ? err.name : "unknown" }),
  );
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
    if (opts.signal.aborted) throw err;
    logFallback("cloudflare", err);
  }

  try {
    const answer = await askImageWithOpenRouter(env, { question: opts.question, image: opts.image });
    return { text: answer.text, provider: "openrouter", model: answer.model };
  } catch (err) {
    if (opts.signal.aborted) throw err;
    logFallback("openrouter", err);
  }

  if (!geminiFallbackOn(env)) throw new ApiError("provider_unavailable");
  const text = await askAboutPdf(env, {
    model: GEMINI_VISION_MODEL,
    prompt: SIMPLE_HINDI + opts.question,
    pdfBase64: opts.image.base64,
    mimeType: opts.image.mimeType,
    signal: opts.signal,
  });
  return {
    text: Array.from(text).slice(0, MAX_ANSWER_CHARS).join(""),
    provider: "gemini",
    model: GEMINI_VISION_MODEL,
  };
}
