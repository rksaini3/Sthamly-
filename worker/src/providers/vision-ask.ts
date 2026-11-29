// Sthamly AI Worker: tasveer par sawal. Pehle Gemini (seedha tasveer padhta hai), fail ho to OpenRouter free vision.
// Raw provider error, prompt aur image kabhi log ya client tak nahi jaate.

import type { Env } from "../env";
import { ProviderError } from "./types";
import { askAboutPdf } from "./gemini-document";
import type { InputImage } from "./gemini-image";
import { askImageWithOpenRouter, SYSTEM_HI } from "./openrouter-vision";

const GEMINI_VISION_MODEL = "gemini-3.8-flash";
const MAX_ANSWER_CHARS = 4000;

export interface ImageAnswer {
  text: string;
  provider: "gemini" | "openrouter";
  model: string;
}

export async function askImageAnswer(
  env: Env,
  opts: { question: string; image: InputImage; signal: AbortSignal },
): Promise<ImageAnswer> {
  try {
    const text = await askAboutPdf(env, {
      model: GEMINI_VISION_MODEL,
      prompt: `${SYSTEM_HI}\n\n${opts.question}`,
      pdfBase64: opts.image.base64,
      mimeType: opts.image.mimeType,
      signal: opts.signal,
    });
    return {
      text: Array.from(text).slice(0, MAX_ANSWER_CHARS).join(""),
      provider: "gemini",
      model: GEMINI_VISION_MODEL,
    };
  } catch (err) {
    // Client ne band kiya to fallback nahi.
    if (opts.signal.aborted) throw err;
    console.error(
      JSON.stringify({ event: "vision_gemini_failed", status: err instanceof ProviderError ? err.status : null }),
    );
  }

  const answer = await askImageWithOpenRouter(env, { question: opts.question, image: opts.image });
  return { text: answer.text, provider: "openrouter", model: answer.model };
}
