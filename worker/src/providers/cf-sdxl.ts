// Sthamly AI Worker: Cloudflare Workers AI Stable Diffusion XL Lightning (free tier).
// FLUX fail hone par text-se-tasveer aur img2img (tasveer se edit) ka fallback. Koi API key nahi, sirf binding.
// Output ka format do tarah ho sakta hai (stream/bytes ya base64): dono sambhalte hain.
// Raw error, prompt aur image bytes kabhi log ya client tak nahi jaate.

import type { Env } from "../env";
import { ApiError } from "../errors";
import type { OutputMime } from "./image-types";
import { askGeminiText } from "./gemini-text";

const TRANSLATE_SYSTEM =
  "You turn a user's image request (it may be in Hindi or Roman Hindi) into ONE concise English prompt for an image model. " +
  "Keep the product's color, design and logo unchanged. Describe the requested scene, model, lighting and background. " +
  "Output only the prompt, with no quotes and no explanation.";

export const CF_SDXL_MODEL = "@cf/bytedance/stable-diffusion-xl-lightning";
const SDXL_TIMEOUT_MS = 60_000;
const MAX_OUTPUT_BYTES = 8 * 1024 * 1024;

interface AiBinding {
  run(model: string, input: Record<string, unknown>): Promise<unknown>;
}
type AiEnv = Env & { AI?: AiBinding };

function sniff(bytes: Uint8Array): OutputMime | null {
  if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) return "image/png";
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "image/jpeg";
  if (bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50) return "image/webp";
  return null;
}

function fromBase64(payload: string): ArrayBuffer {
  const binary = atob(payload.replace(/\s/g, ""));
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
  return bytes.buffer;
}

function withTimeout<T>(work: Promise<T>, ms: number, signal: AbortSignal): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const limit = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new ApiError("provider_unavailable")), ms);
  });
  const aborted = new Promise<never>((_, reject) => {
    if (signal.aborted) reject(new ApiError("provider_unavailable"));
    signal.addEventListener("abort", () => reject(new ApiError("provider_unavailable")), { once: true });
  });
  return Promise.race([work, limit, aborted]).finally(() => {
    if (timer !== undefined) clearTimeout(timer);
  });
}

// SDXL chalata hai. Safal ho to bytes aur mime, warna ApiError.
// Cloudflare ka koi bhi text-se-tasveer model chalata hai (default SDXL Lightning).
export async function runSdxl(
  env: Env,
  input: Record<string, unknown>,
  signal: AbortSignal,
  model: string = CF_SDXL_MODEL,
): Promise<{ bytes: ArrayBuffer; mimeType: OutputMime }> {
  const ai = (env as AiEnv).AI;
  if (!ai) throw new ApiError("provider_unavailable");

  const output = await withTimeout(ai.run(model, input), SDXL_TIMEOUT_MS, signal);

  let buffer: ArrayBuffer;
  if (output instanceof ReadableStream) {
    buffer = await new Response(output).arrayBuffer();
  } else if (output instanceof ArrayBuffer) {
    buffer = output;
  } else if (output instanceof Uint8Array) {
    buffer = output.buffer.slice(output.byteOffset, output.byteOffset + output.byteLength) as ArrayBuffer;
  } else if (typeof output === "object" && output !== null && typeof (output as { image?: unknown }).image === "string") {
    buffer = fromBase64((output as { image: string }).image);
  } else {
    throw new ApiError("provider_unavailable");
  }

  if (buffer.byteLength === 0 || buffer.byteLength > MAX_OUTPUT_BYTES) throw new ApiError("provider_unavailable");
  const mimeType = sniff(new Uint8Array(buffer));
  if (!mimeType) throw new ApiError("provider_unavailable");
  return { bytes: buffer, mimeType };
}

// Cloudflare ka free text model (llama-3.1-8b 30 May 2026 ko band hua, isliye 3.3 70b fp8-fast): user ka (Hindi bhi ho sakta) edit nirdesh ek chhote angrezi image-prompt mein.
// SDXL angrezi prompt samajhta hai. Fail ho to null, caller generic prompt use karta hai.
export const CF_TEXT_MODEL = "@cf/meta/llama-3.3-70b-instruct-fp8-fast";
const TRANSLATE_TIMEOUT_MS = 20_000;
const MAX_PROMPT_CHARS = 600;

export async function englishImagePrompt(env: Env, request: string, signal: AbortSignal): Promise<string | null> {
  const ai = (env as AiEnv).AI;
  if (!ai) return null;
  try {
    const out = await withTimeout(
      ai.run(CF_TEXT_MODEL, {
        messages: [
          {
            role: "system",
            content:
              "You turn a user's image request (it may be in Hindi) into ONE concise English prompt for an image model. " +
              "Keep the product's color, design and logo unchanged. Describe the requested scene, model, lighting and background. " +
              "Output only the prompt, with no quotes and no explanation.",
          },
          { role: "user", content: request.slice(0, 1000) },
        ],
        max_tokens: 150,
      }),
      TRANSLATE_TIMEOUT_MS,
      signal,
    );
    const text =
      typeof out === "object" && out !== null && typeof (out as { response?: unknown }).response === "string"
        ? (out as { response: string }).response.trim()
        : "";
    return text.length > 0 && text.length <= MAX_PROMPT_CHARS ? text : null;
  } catch {
    return null;
  }
}

// Har image model ko angrezi prompt hi jaata hai (Hindi ya Roman Hindi ho to bhi badalta hai).
// Do baar koshish, phir bhi na bane: Latin prompt asli hi jaata hai, Devanagari par provider_unavailable (galat prompt model ko nahi jaata).
// Anuvad Gemini (prompt ka kaam) se; wo fail ho to Cloudflare ka free text model backup.
// Pehle Cloudflare ka free text model (Llama) se angrezi prompt. Gemini sirf aakhri sahara hai.
export async function promptForImageModel(env: Env, text: string, signal: AbortSignal): Promise<string> {
  for (let attempt = 0; attempt < 2; attempt += 1) {
    const english = await englishImagePrompt(env, text, signal);
    if (english !== null) return english;
  }

  const viaGemini = await askGeminiText(env, {
    system: TRANSLATE_SYSTEM,
    user: text.slice(0, 1000),
    maxTokens: 150,
    signal,
  });
  if (viaGemini !== null && viaGemini.length <= MAX_PROMPT_CHARS) return viaGemini;
  // Anuvad na ho paya. Devanagari (ya koi aur non-Latin) prompt par image model garbage banata hai, isliye wahan pehle ki tarah rukte hain.
  // Par Latin akshar wala prompt (English ya Roman Hindi: "ek chalti hui train bnao") mein mukhya shabd model samajh leta hai:
  // translator band hone se poori request na roko, asli prompt hi bhejo.
  if (/^[\x00-\x7F]+$/.test(text)) {
    console.error(JSON.stringify({ event: "image_prompt_translate_failed_using_original" }));
    return text.slice(0, MAX_PROMPT_CHARS);
  }
  throw new ApiError("provider_unavailable");
}


// Tasveer ko edit karne ka fallback (img2img). FLUX.2 partner model hai aur uska bill gateway credits se katta hai,
// isliye credits khatam hon to ye free Neurons par chalta hai.
export async function editImageWithSdxl(
  env: Env,
  opts: { prompt: string; image: { base64: string }; strength?: number },
): Promise<{ bytes: ArrayBuffer; mimeType: OutputMime; text: null }> {
  const imageBytes = Array.from(new Uint8Array(fromBase64(opts.image.base64)));
  const result = await runSdxl(
    env,
    { prompt: opts.prompt, image: imageBytes, strength: opts.strength ?? 0.6 },
    new AbortController().signal,
    CF_SDXL_MODEL,
  );
  return { bytes: result.bytes, mimeType: result.mimeType, text: null };
}
