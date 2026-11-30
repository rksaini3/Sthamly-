// Sthamly AI Worker: Gemini + Google Search (grounding). Jawab ke saath asli web sources (link + title).
// Prompt aur jawab log mein nahi jaate; sirf status code.

import type { Env } from "../env";
import { ProviderError } from "./types";

const GEMINI_BASE = "https://generativelanguage.googleapis.com/v1beta/models";
const SEARCH_MODEL = "gemini-3.8-flash";
const TIMEOUT_MS = 60_000;
const MAX_OUTPUT_TOKENS = 1024;
const MAX_SOURCES = 5;

export interface WebSource {
  title: string;
  url: string;
}

export interface SearchAnswer {
  text: string;
  sources: WebSource[];
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

// groundingMetadata.groundingChunks se sirf http(s) links. Dobara wale aur ajeeb links hata kar.
export function extractSources(body: unknown): WebSource[] {
  if (!isRecord(body) || !Array.isArray(body.candidates)) return [];
  const first: unknown = body.candidates[0];
  if (!isRecord(first) || !isRecord(first.groundingMetadata)) return [];
  const chunks = first.groundingMetadata.groundingChunks;
  if (!Array.isArray(chunks)) return [];

  const out: WebSource[] = [];
  const seen = new Set<string>();
  for (const chunk of chunks) {
    if (!isRecord(chunk) || !isRecord(chunk.web)) continue;
    const url = typeof chunk.web.uri === "string" ? chunk.web.uri : "";
    if (!/^https?:\/\//.test(url) || seen.has(url)) continue;
    seen.add(url);
    const rawTitle = typeof chunk.web.title === "string" ? chunk.web.title.trim() : "";
    out.push({ title: rawTitle.length > 0 ? rawTitle.slice(0, 120) : url, url });
    if (out.length >= MAX_SOURCES) break;
  }
  return out;
}

function extractText(body: unknown): string {
  if (!isRecord(body) || !Array.isArray(body.candidates)) return "";
  const first: unknown = body.candidates[0];
  if (!isRecord(first) || !isRecord(first.content) || !Array.isArray(first.content.parts)) return "";
  return first.content.parts
    .map((part) => (isRecord(part) && part.thought !== true && typeof part.text === "string" ? part.text : ""))
    .join("")
    .trim();
}

export async function askWithGoogleSearch(
  env: Env,
  opts: { prompt: string; signal: AbortSignal },
): Promise<SearchAnswer> {
  const connect = new AbortController();
  const timer = setTimeout(() => connect.abort(), TIMEOUT_MS);
  let res: Response;
  try {
    res = await fetch(`${GEMINI_BASE}/${SEARCH_MODEL}:generateContent`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": env.GEMINI_API_KEY,
      },
      body: JSON.stringify({
        contents: [{ parts: [{ text: opts.prompt }] }],
        tools: [{ google_search: {} }],
        generationConfig: { maxOutputTokens: MAX_OUTPUT_TOKENS },
      }),
      signal: AbortSignal.any([opts.signal, connect.signal]),
    });
  } catch {
    throw new ProviderError("gemini", null, true);
  } finally {
    clearTimeout(timer);
  }

  if (!res.ok) {
    console.error(JSON.stringify({ event: "market_search_http", status: res.status }));
    await res.body?.cancel().catch(() => {});
    throw new ProviderError("gemini", res.status, res.status >= 500 || res.status === 429);
  }

  let body: unknown;
  try {
    body = await res.json();
  } catch {
    throw new ProviderError("gemini", res.status, false);
  }
  return { text: extractText(body), sources: extractSources(body) };
}
