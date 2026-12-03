// Sthamly AI Worker: Gemini tasveer edit FALLBACK. Sirf tab chalta hai jab Cloudflare edit/background fail ho.
// Ek tasveer + ek prompt jaata hai, badli hui tasveer wapas aati hai. Koi SDK nahi, sirf REST.
// API key header mein jaati hai (URL mein nahi). Raw response, prompt aur image bytes kabhi log nahi hote.
// Koi bhi failure par null: caller error dikhane ki jagah pichhla raasta (ya saaf message) chunta hai.

import type { Env } from "../env";
import { ALLOWED_OUTPUT_MIME, type EditedImage, type InputImage, type OutputMime } from "./image-types";

const GEMINI_IMAGE_MODEL = "gemini-2.5-flash-image";
const GEMINI_IMAGE_URL = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_IMAGE_MODEL}:generateContent`;
const EDIT_TIMEOUT_MS = 60_000;
// Output tasveer ka upper limit, taaki koi bahut badi response memory na bhar de.
const MAX_OUTPUT_BYTES = 10 * 1024 * 1024;

interface GeminiPart {
  text?: unknown;
  inlineData?: { mimeType?: unknown; data?: unknown };
}

interface GeminiResponse {
  candidates?: { content?: { parts?: GeminiPart[] } }[];
}

function asOutputMime(value: unknown): OutputMime {
  return typeof value === "string" && (ALLOWED_OUTPUT_MIME as readonly string[]).includes(value)
    ? (value as OutputMime)
    : "image/png";
}

function decodeBase64(payload: string): ArrayBuffer | null {
  try {
    const binary = atob(payload.replace(/\s/g, ""));
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
    return bytes.buffer;
  } catch {
    return null;
  }
}

// Ek tasveer ko prompt ke hisaab se badalta hai. Kaam na ho to null.
export async function editImageWithGemini(
  env: Env,
  opts: { prompt: string; image: InputImage; signal: AbortSignal },
): Promise<EditedImage | null> {
  const key = env.GEMINI_API_KEY;
  if (!key) return null;

  const signal = AbortSignal.any([opts.signal, AbortSignal.timeout(EDIT_TIMEOUT_MS)]);
  let res: Response;
  try {
    res = await fetch(GEMINI_IMAGE_URL, {
      method: "POST",
      headers: { "x-goog-api-key": key, "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [
          {
            parts: [
              { text: opts.prompt },
              { inlineData: { mimeType: opts.image.mimeType, data: opts.image.base64 } },
            ],
          },
        ],
        generationConfig: { responseModalities: ["TEXT", "IMAGE"] },
      }),
      signal,
    });
  } catch {
    console.error(JSON.stringify({ event: "image_gemini_edit_failed", reason: "network" }));
    return null;
  }
  if (!res.ok) {
    await res.body?.cancel().catch(() => {});
    console.error(JSON.stringify({ event: "image_gemini_edit_failed", status: res.status }));
    return null;
  }

  let body: GeminiResponse;
  try {
    body = (await res.json()) as GeminiResponse;
  } catch {
    return null;
  }
  const parts = body.candidates?.[0]?.content?.parts ?? [];
  const inline = parts.find((p) => typeof p.inlineData?.data === "string")?.inlineData;
  if (!inline || typeof inline.data !== "string") return null;

  const bytes = decodeBase64(inline.data);
  if (!bytes || bytes.byteLength === 0 || bytes.byteLength > MAX_OUTPUT_BYTES) return null;

  const texts = parts
    .map((p) => (typeof p.text === "string" ? p.text.trim() : ""))
    .filter((t) => t.length > 0);
  return {
    bytes,
    mimeType: asOutputMime(inline.mimeType),
    text: texts.length > 0 ? texts.join("\n") : null,
  };
}
