// Sthamly AI Worker: user ki chhoti baat ko tasveer model ke liye poori, saaf English prompt mein badalta hai.
// Groq (text model) ek prompt likhta hai. Koi bhi gadbad ho to user ka original text hi jaata hai: kaam kabhi nahi rukta.
// Prompt kabhi log nahi hota.

import type { Env } from "../env";
import { askGroqText } from "./groq-text";
import { MAX_IMAGE_PROMPT_CHARS } from "./image";

const ENHANCE_MODEL = "llama-3.3-70b-versatile";
const ENHANCE_TIMEOUT_MS = 15_000;
const ENHANCE_MAX_TOKENS = 200;

const SYSTEM_PROMPT = [
  "You write ONE prompt for a text-to-image model.",
  "Output only the prompt text. English only. No preamble, no quotes, no labels, under 90 words.",
  "Rules:",
  "- Keep the exact subject the user asked for. Do not swap it for something else.",
  "- If the user writes in Hindi, Hinglish or any other language, translate the meaning.",
  "- Describe the subject concretely: its real colour, shape, texture, size, and how it looks.",
  "- Unless the user asks for another style, make it a single realistic photograph: natural soft light, sharp focus, one main subject centred, simple uncluttered background, true-to-life colours.",
  "- Never add text, letters, numbers, logos, watermarks, borders, collages or several different subjects.",
].join("\n");

// Model ka jawab saaf karke check karta hai. Khaali ya bahut lamba ho to null.
export function tidyEnhancedPrompt(raw: string): string | null {
  const text = raw
    .trim()
    .replace(/^(prompt|image prompt)\s*:\s*/i, "")
    .replace(/^["'`\s]+|["'`\s]+$/g, "")
    .trim();
  if (text.length === 0) return null;
  if (Array.from(text).length > MAX_IMAGE_PROMPT_CHARS) return null;
  return text;
}

export async function enhanceImagePrompt(env: Env, userPrompt: string, signal: AbortSignal): Promise<string> {
  try {
    const timeout = AbortSignal.timeout(ENHANCE_TIMEOUT_MS);
    const raw = await askGroqText(env, {
      model: ENHANCE_MODEL,
      system: SYSTEM_PROMPT,
      user: userPrompt,
      maxTokens: ENHANCE_MAX_TOKENS,
      signal: AbortSignal.any([signal, timeout]),
    });
    return tidyEnhancedPrompt(raw) ?? userPrompt;
  } catch {
    return userPrompt;
  }
}
