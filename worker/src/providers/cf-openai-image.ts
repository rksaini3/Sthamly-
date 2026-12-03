// Sthamly AI Worker: Cloudflare par OpenAI gpt-image-2 (PAID). Sirf ENABLE_PAID_IMAGE="true" par chalta hai.
// Edit: input tasveer "images" array mein (base64 ya data URI). Output: result.image (URL ya base64).
// Raw error, prompt aur image bytes kabhi log ya client tak nahi jaate.

import type { Env } from "../env";
import { ApiError } from "../errors";
import type { EditedImage, InputImage, OutputMime } from "./image-types";

export const CF_OPENAI_IMAGE_MODEL = "openai/gpt-image-2";
const TIMEOUT_MS = 90_000;
const MAX_OUTPUT_BYTES = 10 * 1024 * 1024;

interface AiBinding {
  run(model: string, input: Record<string, unknown>): Promise<unknown>;
}
type AiEnv = Env & { AI?: AiBinding };

export function paidImageOn(env: Env): boolean {
  return (env as { ENABLE_PAID_IMAGE?: string }).ENABLE_PAID_IMAGE === "true";
}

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

// Tasveer ke liye prompt + (optional) input tasveer. Edit ke liye images mein input.
export async function openAiImage(
  env: Env,
  opts: { prompt: string; image?: InputImage; signal: AbortSignal },
): Promise<EditedImage> {
  if (!paidImageOn(env)) throw new ApiError("provider_unavailable");
  const ai = (env as AiEnv).AI;
  if (!ai) throw new ApiError("provider_unavailable");

  const input: Record<string, unknown> = { prompt: opts.prompt, output_format: "png" };
  if (opts.image) {
    input.images = [`data:${opts.image.mimeType};base64,${opts.image.base64}`];
  }

  const limit = new Promise<never>((_, reject) => {
    const timer = setTimeout(() => reject(new ApiError("provider_unavailable")), TIMEOUT_MS);
    opts.signal.addEventListener("abort", () => clearTimeout(timer), { once: true });
  });
  const output = await Promise.race([ai.run(CF_OPENAI_IMAGE_MODEL, input), limit]);

  const result = (output as { result?: { image?: unknown } } | null)?.result;
  const image = result?.image;
  let buffer: ArrayBuffer;
  if (typeof image === "string" && image.startsWith("https://")) {
    const res = await fetch(image, { signal: opts.signal });
    if (!res.ok) throw new ApiError("provider_unavailable");
    buffer = await res.arrayBuffer();
  } else if (typeof image === "string" && image.length > 0) {
    buffer = fromBase64(image);
  } else {
    throw new ApiError("provider_unavailable");
  }

  if (buffer.byteLength === 0 || buffer.byteLength > MAX_OUTPUT_BYTES) throw new ApiError("provider_unavailable");
  const mimeType = sniff(new Uint8Array(buffer));
  if (!mimeType) throw new ApiError("provider_unavailable");
  return { bytes: buffer, mimeType, text: null };
}
