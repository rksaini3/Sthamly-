// Sthamly AI Worker: Gemini document adapter (PDF par sawal ya summary).
// PDF ko inline_data (base64) ke roop mein bhejte hain, saath mein prompt. Jawab text mein aata hai.
// REST generateContent use hota hai, koi SDK nahi. API key header mein jaati hai (URL mein nahi).
// Raw response, error body, prompt aur PDF bytes kabhi log ya client tak nahi jaate.

import type { Env } from "../env";
import { ProviderError } from "./types";

const GEMINI_BASE = "https://generativelanguage.googleapis.com/v1beta/models";
const ASK_TIMEOUT_MS = 90_000;
// Thinking wale Gemini models ke liye kaafi jagah, taaki jawab khaali na aaye.
const MAX_OUTPUT_TOKENS = 8192;

export type InlineMime =
  | "application/pdf"
  | "image/jpeg"
  | "image/png"
  | "image/webp"
  | "audio/webm"
  | "audio/mp4"
  | "audio/mpeg"
  | "audio/wav"
  | "audio/ogg";

interface AskOptions {
  model: string;
  prompt: string;
  // Base64 PDF bytes, bina "data:" prefix ke.
  pdfBase64: string;
  // File ka mime. Default PDF. Tasveer ke liye image/jpeg, image/png ya image/webp. Awaaz ke liye audio/*.
  mimeType?: InlineMime;
  signal: AbortSignal;
}

// Unknown JSON ko object ki tarah padhne ke liye chhota helper.
function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

// Kisi field ki string value, nahi to null. Log mein sirf yahi code jaata hai, content nahi.
function codeField(obj: unknown, key: string): string | null {
  if (!isRecord(obj)) return null;
  const value = obj[key];
  return typeof value === "string" ? value : null;
}

// Response: candidates[0].content.parts[].text. Pehla candidate hi lete hain.
// Thought parts (model ki andar ki soch) jawab mein nahi jaate. Khaali ya block hone par code log hota hai.
function extractText(body: unknown): string {
  if (!isRecord(body) || !Array.isArray(body.candidates)) {
    const block = codeField(isRecord(body) ? body.promptFeedback : undefined, "blockReason");
    console.error(JSON.stringify({ event: "gemini_document_no_candidates", block_reason: block }));
    throw new ProviderError("gemini", null, false);
  }
  const first: unknown = body.candidates[0];
  if (!isRecord(first) || !isRecord(first.content) || !Array.isArray(first.content.parts)) {
    console.error(JSON.stringify({ event: "gemini_document_no_content", finish: codeField(first, "finishReason") }));
    throw new ProviderError("gemini", null, false);
  }

  const texts: string[] = [];
  for (const part of first.content.parts) {
    if (isRecord(part) && part.thought !== true && typeof part.text === "string") texts.push(part.text);
  }
  const joined = texts.join("").trim();
  if (joined.length === 0) {
    console.error(JSON.stringify({ event: "gemini_document_empty", finish: codeField(first, "finishReason") }));
    throw new ProviderError("gemini", null, false);
  }
  return joined;
}

// PDF (ya tasveer, awaaz) par prompt chalata hai. Document part pehle, text baad mein (docs ki salah ke hisaab se).
export async function askAboutPdf(env: Env, opts: AskOptions): Promise<string> {
  const connectController = new AbortController();
  const timer = setTimeout(() => connectController.abort(), ASK_TIMEOUT_MS);
  const signal = AbortSignal.any([opts.signal, connectController.signal]);

  const url = `${GEMINI_BASE}/${encodeURIComponent(opts.model)}:generateContent`;

  let res: Response;
  try {
    res = await fetch(url, {
      method: "POST",
      headers: {
        "x-goog-api-key": env.GEMINI_API_KEY,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        contents: [
          {
            parts: [
              { inline_data: { mime_type: opts.mimeType ?? "application/pdf", data: opts.pdfBase64 } },
              { text: opts.prompt },
            ],
          },
        ],
        generationConfig: {
          maxOutputTokens: MAX_OUTPUT_TOKENS,
          temperature: 0.4,
        },
      }),
      signal,
    });
  } catch {
    throw new ProviderError("gemini", null, true);
  } finally {
    clearTimeout(timer);
  }

  if (!res.ok) {
    const retryable = res.status >= 500 || res.status === 429;
    // Sirf status code log hota hai. Error body mein prompt ya PDF ka hissa ho sakta hai.
    console.error(JSON.stringify({ event: "gemini_document_http", status: res.status }));
    await res.body?.cancel().catch(() => {});
    throw new ProviderError("gemini", res.status, retryable);
  }

  let body: unknown;
  try {
    body = await res.json();
  } catch {
    console.error(JSON.stringify({ event: "gemini_document_bad_json", status: res.status }));
    throw new ProviderError("gemini", res.status, false);
  }

  return extractText(body);
}