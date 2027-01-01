// Sthamly AI Worker: POST /api/share-style. Share card ke liye AI sirf template, rang aur ek chhoti line chunta hai।
// Design khud nahi banata: sirf pehle se bane templates aur palettes mein se chunta hai, isliye card hamesha sahi dikhta hai।
// Sirf login user. Din ki seema KV counter se hai. Jawab ka text log mein nahi jaata.

import { authenticate } from "../auth";
import { loadConfig, type Env } from "../env";
import { ApiError, toErrorResponse } from "../errors";
import { askGeminiText } from "../providers/gemini-text";

export const STYLE_TEMPLATES = ["hero", "panel", "poster", "stat", "checklist", "split", "quote", "breaking"] as const;
export const STYLE_PALETTES = ["teal", "sunset", "midnight", "saffron", "forest", "noir"] as const;

const DAILY_STYLE_LIMIT = 20;
const MAX_BODY_BYTES = 8 * 1024;
const MAX_ANSWER_CHARS = 1500;
const MAX_HOOK_CHARS = 40;

export interface StyleChoice {
  template: string;
  palette: string;
  hook: string;
}

const SYSTEM = `तुम Sthamly के share card के लिए डिज़ाइन चुनने वाले सहायक हो। दिए गए जवाब के लिए:
- template: इनमें से एक: hero (ऊपर चित्र, नीचे बात), panel (सफ़ेद डिब्बे में बात), poster (बड़ा शीर्षक), stat (जवाब में कोई संख्या हो तो उसे बड़ा दिखाना), checklist (मुख्य बिंदु ✓ के साथ), split (बाएँ रंग का कॉलम, दाएँ बात), quote (बड़ा quote mark), breaking (ऊपर रंग की पट्टी पर छोटा लेबल)
- palette: इनमें से एक: teal, sunset, midnight, saffron, forest, noir
- hook: एक छोटी आकर्षक हिंदी पंक्ति, 40 अक्षर से कम, जो पढ़ने वाले को रोके।
सिर्फ़ JSON दो, जैसे {"template":"...","palette":"...","hook":"..."}। कोई और लिखावट नहीं।`;

// Model ke jawab se JSON nikalta hai aur sirf allowed naam manta hai। Galat ho to null।
export function parseStyle(raw: string | null): StyleChoice | null {
  if (!raw) return null;
  const m = raw.match(/\{[\s\S]*\}/);
  if (!m) return null;
  let obj: unknown;
  try {
    obj = JSON.parse(m[0]);
  } catch {
    return null;
  }
  if (typeof obj !== "object" || obj === null) return null;
  const o = obj as Record<string, unknown>;
  const template = typeof o.template === "string" && (STYLE_TEMPLATES as readonly string[]).includes(o.template) ? o.template : null;
  const palette = typeof o.palette === "string" && (STYLE_PALETTES as readonly string[]).includes(o.palette) ? o.palette : null;
  if (!template || !palette) return null;
  const hook = typeof o.hook === "string" ? Array.from(o.hook.trim()).slice(0, MAX_HOOK_CHARS).join("") : "";
  return { template, palette, hook };
}

export async function chooseStyle(env: Env, answer: string): Promise<StyleChoice | null> {
  const text = Array.from(answer).slice(0, MAX_ANSWER_CHARS).join("");
  const raw = await askGeminiText(env, {
    system: SYSTEM,
    user: text,
    maxTokens: 120,
    signal: AbortSignal.timeout(8000),
  });
  return parseStyle(raw);
}

async function consumeDailyStyle(env: Env, userId: string): Promise<void> {
  const day = new Date(Date.now() + 5.5 * 60 * 60 * 1000).toISOString().slice(0, 10);
  const key = `sharestyle:${userId}:${day}`;
  const used = Number((await env.STATE.get(key)) ?? "0");
  if (used >= DAILY_STYLE_LIMIT) {
    throw new ApiError("rate_limited", "आज के डिज़ाइन सुझाव की सीमा पूरी हो गई। कल फिर कोशिश करें।");
  }
  await env.STATE.put(key, String(used + 1), { expirationTtl: 2 * 24 * 60 * 60 });
}

export async function handleShareStyle(request: Request, env: Env, _ctx: ExecutionContext): Promise<Response> {
  try {
    loadConfig(env);
    if (request.method !== "POST") throw new ApiError("invalid_request");
    const user = await authenticate(request, env);

    const raw = await request.text();
    if (new TextEncoder().encode(raw).byteLength > MAX_BODY_BYTES) throw new ApiError("invalid_request", "अनुरोध बहुत बड़ा है।");
    let parsed: unknown;
    try {
      parsed = JSON.parse(raw);
    } catch {
      throw new ApiError("invalid_request");
    }
    const answer = typeof parsed === "object" && parsed !== null ? (parsed as Record<string, unknown>).answer : undefined;
    if (typeof answer !== "string" || answer.trim().length === 0) throw new ApiError("invalid_request", "जवाब का text दें।");

    await consumeDailyStyle(env, user.id);
    const style = await chooseStyle(env, answer);
    return new Response(JSON.stringify({ style }), {
      status: 200,
      headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
    });
  } catch (err) {
    if (!(err instanceof ApiError)) {
      console.error(JSON.stringify({ event: "share_style_failed", name: err instanceof Error ? err.name : "unknown" }));
      return toErrorResponse(new ApiError("provider_unavailable", "डिज़ाइन सुझाव अभी नहीं मिला। थोड़ी देर बाद फिर कोशिश करें।"));
    }
    return toErrorResponse(err);
  }
}
