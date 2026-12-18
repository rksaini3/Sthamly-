// Sthamly AI Worker: POST /api/cards. Hindi ख़बर कार्ड ya WhatsApp status poster ka PNG banata hai.
// Sirf login user. Browser Rendering (Chrome) par chalta hai, aur din ki seema KV counter se hai.
// Body: { kind: "news" | "status", headline?|title?, message?, source?, date? }. Bina raw HTML ke, sirf text.
// Galat input ya render fail par saaf Hindi error. User ka text log mein nahi jaata.

import { authenticate } from "../auth";
import { loadConfig, type Env } from "../env";
import { ApiError, toErrorResponse } from "../errors";
import { renderHtmlToPng } from "../render/browserPng";
import { fontFaceCss, newsCardHtml, statusPosterHtml } from "../render/htmlCards";
import fontBold from "../assets/fonts/NotoSansDevanagari_700Bold.ttf";
import fontRegular from "../assets/fonts/NotoSansDevanagari_400Regular.ttf";

const DAILY_CARD_LIMIT = 30;
const MAX_BODY_BYTES = 4 * 1024;
const MAX_HEADLINE_CHARS = 180;
const MAX_MESSAGE_CHARS = 400;
const MAX_SHORT_CHARS = 60;

type CardKind = "news" | "status";

interface CardRequest {
  kind: CardKind;
  headline: string;
  message: string;
  source: string;
  date: string;
}

function invalid(message?: string): ApiError {
  return new ApiError("invalid_request", message);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function clip(value: unknown, max: number): string {
  if (value === undefined || value === null) return "";
  if (typeof value !== "string") throw invalid();
  return Array.from(value.trim()).slice(0, max).join("");
}

export async function readCardBody(request: Request): Promise<CardRequest> {
  const contentType = request.headers.get("Content-Type") ?? "";
  if (!contentType.toLowerCase().startsWith("application/json")) throw invalid();

  const raw = await request.text();
  if (new TextEncoder().encode(raw).byteLength > MAX_BODY_BYTES) throw invalid("अनुरोध बहुत बड़ा है।");

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw invalid();
  }
  if (!isRecord(parsed)) throw invalid();

  if (parsed.kind !== "news" && parsed.kind !== "status") throw invalid("यह कार्ड का प्रकार सही नहीं है।");
  const kind: CardKind = parsed.kind;

  if (kind === "news") {
    const headline = clip(parsed.headline, MAX_HEADLINE_CHARS);
    if (headline.length === 0) throw invalid("ख़बर का शीर्षक लिखें।");
    return {
      kind,
      headline,
      message: "",
      source: clip(parsed.source, MAX_SHORT_CHARS),
      date: clip(parsed.date, MAX_SHORT_CHARS),
    };
  }

  const title = clip(parsed.title, MAX_SHORT_CHARS);
  const message = clip(parsed.message, MAX_MESSAGE_CHARS);
  if (title.length === 0 && message.length === 0) throw invalid("पोस्टर के लिए शीर्षक या संदेश लिखें।");
  return { kind, headline: title, message, source: "", date: "" };
}

// Din ki seema: user ek din mein DAILY_CARD_LIMIT se zyada card nahi banaayega. KV counter.
async function consumeDailyCard(env: Env, userId: string): Promise<void> {
  const day = new Date(Date.now() + 5.5 * 60 * 60 * 1000).toISOString().slice(0, 10);
  const key = `cards:${userId}:${day}`;
  const used = Number((await env.STATE.get(key)) ?? "0");
  if (used >= DAILY_CARD_LIMIT) {
    throw new ApiError("rate_limited", "आज के कार्ड की सीमा पूरी हो गई। कल फिर कोशिश करें।");
  }
  await env.STATE.put(key, String(used + 1), { expirationTtl: 2 * 24 * 60 * 60 });
}

let fontCssCache: string | null = null;
function fonts(): string {
  if (fontCssCache === null) fontCssCache = fontFaceCss(new Uint8Array(fontRegular), new Uint8Array(fontBold));
  return fontCssCache;
}

export async function handleCards(request: Request, env: Env, _ctx: ExecutionContext): Promise<Response> {
  try {
    loadConfig(env);
    if (request.method !== "POST") throw invalid();

    const user = await authenticate(request, env);
    const body = await readCardBody(request);
    await consumeDailyCard(env, user.id);

    const png =
      body.kind === "news"
        ? await renderHtmlToPng(
            env,
            newsCardHtml({ headline: body.headline, source: body.source, date: body.date, fonts: fonts() }),
            1080,
            1080,
          )
        : await renderHtmlToPng(
            env,
            statusPosterHtml({ title: body.headline, message: body.message, fonts: fonts() }),
            1080,
            1920,
          );

    return new Response(png, {
      status: 200,
      headers: { "Content-Type": "image/png", "Cache-Control": "no-store" },
    });
  } catch (err) {
    if (!(err instanceof ApiError)) {
      console.error(JSON.stringify({ event: "cards_render_failed", name: err instanceof Error ? err.name : "unknown" }));
      return toErrorResponse(new ApiError("provider_unavailable", "कार्ड अभी नहीं बन पाया। थोड़ी देर बाद फिर कोशिश करें।"));
    }
    return toErrorResponse(err);
  }
}
