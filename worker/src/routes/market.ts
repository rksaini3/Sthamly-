// Sthamly AI Worker: /api/market/price (POST { item }).
// Gemini + Google Search se taaza mandi/bazaar bhaav, asli web sources ke saath.
// Source na mile to koi bhaav nahi dikhta. Credit tabhi katta hai jab jawab mile. Sirf login user.

import { authenticate } from "../auth";
import { loadConfig, type Env } from "../env";
import { ApiError, toErrorResponse } from "../errors";
import { assertCredits, CREDITS_CHAT, spendCredits } from "../credits";
import { askWithGoogleSearch } from "../providers/gemini-search";
import { ProviderError } from "../providers/types";
import { createSupabase } from "../supabase";

const MAX_ITEM_CHARS = 80;
// Model ko yahi wording dene ko kahte hain. Isi se pata chalta hai ki bhaav mila ya nahi.
export const NOT_FOUND_CORE = "भरोसेमंद ताज़ा भाव नहीं मिला";
const NOT_FOUND_MESSAGE = `${NOT_FOUND_CORE}। भाव नहीं दिखाया गया।`;

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" },
  });
}

async function readBody(request: Request): Promise<Record<string, unknown>> {
  let parsed: unknown;
  try {
    parsed = await request.json();
  } catch {
    throw new ApiError("invalid_request", "अनुरोध सही नहीं है।");
  }
  if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
    throw new ApiError("invalid_request", "अनुरोध सही नहीं है।");
  }
  return parsed as Record<string, unknown>;
}

// Bharat ka aaj (IST) YYYY-MM-DD.
export function istToday(now: number = Date.now()): string {
  return new Date(now + 5.5 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

// Taaza bhaav 2 ghante tak KV mein. Key mein din hai, to naye din par purana bhaav nahi chalega.
export const MARKET_CACHE_TTL_SECONDS = 7200;

export function marketCacheKey(item: string, day: string): string {
  return `market:v1:${day}:${item.trim().toLowerCase().replace(/\s+/g, " ")}`;
}

interface CachedMarket {
  found: true;
  text: string;
  sources: { title: string; url: string }[];
  searched_on: string;
}

function isCachedMarket(v: unknown): v is CachedMarket {
  if (typeof v !== "object" || v === null) return false;
  const o = v as Record<string, unknown>;
  return o.found === true && typeof o.text === "string" && Array.isArray(o.sources);
}

// KV bina chale bhi jawab chalna chahiye, isliye har KV call try/catch mein.
async function readMarketCache(kv: KVNamespace, key: string): Promise<CachedMarket | null> {
  try {
    const raw = await kv.get(key);
    if (raw === null) return null;
    const parsed: unknown = JSON.parse(raw);
    return isCachedMarket(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

async function writeMarketCache(kv: KVNamespace, key: string, value: CachedMarket): Promise<void> {
  try {
    await kv.put(key, JSON.stringify(value), { expirationTtl: MARKET_CACHE_TTL_SECONDS });
  } catch {
    // Cache na likha gaya to koi baat nahi, jawab user ko mil chuka hai.
  }
}

export function buildPrompt(item: string, today: string): string {
  return [
    `आज की तारीख: ${today} (भारत समय)।`,
    `सामान: ${item}`,
    "काम: भारत में इस सामान का सबसे ताज़ा मंडी या बाज़ार भाव वेब खोज से ढूँढो।",
    "जवाब हिंदी में, बहुत छोटा दो: भाव, इकाई (जैसे प्रति किलो), और वह तारीख जिसका भाव है।",
    `अगर भरोसेमंद ताज़ा भाव न मिले, तो सिर्फ़ यह लिखो: "${NOT_FOUND_MESSAGE}"`,
    "अनुमान न लगाओ।",
  ].join("\n");
}

export async function handleMarket(request: Request, env: Env): Promise<Response> {
  const traceId = crypto.randomUUID();
  try {
    if (request.method !== "POST") throw new ApiError("invalid_request", "रास्ता नहीं मिला।");
    loadConfig(env);
    const user = await authenticate(request, env);
    const db = createSupabase(env);

    const body = await readBody(request);
    const item = typeof body.item === "string" ? body.item.trim() : "";
    if (item.length === 0) throw new ApiError("invalid_request", "सामान का नाम लिखें।");
    if (Array.from(item).length > MAX_ITEM_CHARS) {
      throw new ApiError("invalid_request", `सामान का नाम ${MAX_ITEM_CHARS} अक्षरों से छोटा रखें।`);
    }

    await assertCredits(db, user.id, CREDITS_CHAT);

    const day = istToday();
    const cacheKey = marketCacheKey(item, day);
    const cached = await readMarketCache(env.STATE, cacheKey);
    if (cached !== null) return json({ ...cached, cached: true });

    const answer = await askWithGoogleSearch(env, {
      prompt: buildPrompt(item, day),
      signal: request.signal,
    });

    const found =
      answer.text.length > 0 && answer.sources.length > 0 && !answer.text.includes(NOT_FOUND_CORE);
    if (!found) return json({ found: false, message: NOT_FOUND_MESSAGE });

    const result: CachedMarket = {
      found: true,
      text: answer.text,
      sources: answer.sources,
      searched_on: day,
    };
    await writeMarketCache(env.STATE, cacheKey, result);
    await spendCredits(db, user.id, CREDITS_CHAT, `market:${traceId}`);
    return json({ ...result, cached: false });
  } catch (err) {
    if (err instanceof ProviderError) {
      return toErrorResponse(new ApiError("provider_unavailable"), traceId);
    }
    return toErrorResponse(err, traceId);
  }
}
