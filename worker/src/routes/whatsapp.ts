// Sthamly AI Worker: WhatsApp channel.
// GET  /api/whatsapp/webhook   Meta ka verify handshake
// POST /api/whatsapp/webhook   inbound messages (signature check ke baad); jawab waitUntil mein
// POST /api/whatsapp/link-code (login) 10 minute ka 6-digit code; WhatsApp par "LINK 123456" bhejne se jud jaata hai
// GET  /api/whatsapp/status    (login) juda hai ya nahi
// DELETE /api/whatsapp/link    (login) juda hua number hataye
import type { Env } from "../env";
import { loadConfig } from "../env";
import { authenticate, type AuthUser } from "../auth";
import { ApiError } from "../errors";
import { createSupabase, type SupabaseClient } from "../supabase";
import { loadUserContext } from "../plan";
import { assertChatAllowance } from "../credits";
import { assertBudget } from "../budget";
import { routeChat } from "../providers/router";
import { estimateCostInr } from "../providers/types";
import { askImageWithOpenRouter } from "../providers/openrouter-vision";
import { assertAudioAllowed, AudioInputError } from "../providers/whisper";
import { listCustomAgents } from "../customAgents";
import { transcribeWithFallback } from "./voice";
import { sha256Hex } from "../optimizer/keys";
import {
  downloadMedia,
  generateLinkCode,
  hashLinkCode,
  type InboundMessage,
  LINK_CODE_TTL_MS,
  parseInbound,
  parseLinkCode,
  sendReply,
  toBase64,
  verifySignature,
} from "../whatsapp";

const USD_TO_INR = 93; // chat.ts aur voice.ts ke saath same
const VISION_COST_INR_ESTIMATE = 0.5; // image-chat.ts ke ASK_COST_INR_ESTIMATE ke saath same
const DEDUPE_TTL_SECONDS = 24 * 60 * 60;
const LINK_FAIL_LIMIT = 5;
const LINK_FAIL_TTL_SECONDS = 60 * 60;
const WA_ID_RE = /^[0-9]{6,20}$/;
const IMAGE_MIME = new Set(["image/jpeg", "image/png", "image/webp"]);
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function json(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
  });
}

function logEvent(event: string, extra: Record<string, unknown> = {}): void {
  console.error(JSON.stringify({ event, ...extra }));
}

function errName(err: unknown): string {
  return err instanceof Error ? err.name : "unknown";
}

// ---- Webhook ----

export async function handleWhatsappWebhook(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
  if (request.method === "GET") {
    const url = new URL(request.url);
    const mode = url.searchParams.get("hub.mode");
    const token = url.searchParams.get("hub.verify_token");
    const challenge = url.searchParams.get("hub.challenge");
    if (mode === "subscribe" && env.WHATSAPP_VERIFY_TOKEN && token === env.WHATSAPP_VERIFY_TOKEN && challenge) {
      return new Response(challenge, { status: 200, headers: { "content-type": "text/plain" } });
    }
    return new Response("forbidden", { status: 403 });
  }

  if (request.method !== "POST") return json(405, { error: { code: "invalid_request", message: "Method galat hai." } });

  if (!env.WHATSAPP_APP_SECRET) {
    logEvent("whatsapp_webhook_secret_missing");
    return new Response("not configured", { status: 503 });
  }

  const raw = await request.text();
  const ok = await verifySignature(env.WHATSAPP_APP_SECRET, raw, request.headers.get("x-hub-signature-256"));
  if (!ok) {
    logEvent("whatsapp_webhook_bad_signature");
    return new Response("unauthorized", { status: 401 });
  }

  let body: unknown = null;
  try {
    body = JSON.parse(raw);
  } catch {
    return new Response("ok", { status: 200 });
  }

  const messages = parseInbound(body);
  if (messages.length > 0) {
    const db = createSupabase(env);
    ctx.waitUntil(
      (async () => {
        for (const msg of messages) {
          try {
            await processMessage(env, db, msg);
          } catch (err) {
            logEvent("whatsapp_message_failed", { kind: msg.kind, error_name: errName(err) });
          }
        }
      })(),
    );
  }
  // Meta ko jaldi 200 chahiye; retry se bachne ke liye hamesha 200.
  return new Response("ok", { status: 200 });
}

async function processMessage(env: Env, db: SupabaseClient, msg: InboundMessage): Promise<void> {
  if (!WA_ID_RE.test(msg.waId)) return;

  // Meta kabhi-kabhi wahi message dobara bhejta hai.
  const dedupeKey = `wa:msg:${await sha256Hex(msg.messageId)}`;
  if (await env.STATE.get(dedupeKey)) return;
  await env.STATE.put(dedupeKey, "1", { expirationTtl: DEDUPE_TTL_SECONDS });

  const link = await db.select<{ user_id: string }>("whatsapp_links", `wa_id=eq.${msg.waId}&select=user_id`);
  const userId = link[0]?.user_id;

  if (!userId) {
    if (msg.kind === "text" && msg.text) {
      const code = parseLinkCode(msg.text);
      if (code) {
        await tryLink(env, db, msg.waId, code);
        return;
      }
    }
    await sendReply(
      env,
      msg.waId,
      "Sthamly से जुड़ने के लिए पहले ऐप या वेब में WhatsApp जोड़ने का कोड लें, फिर यहाँ `LINK 123456` जैसा भेजें (कोड 10 मिनट में खत्म होता है)।",
    );
    return;
  }

  await answerForUser(env, db, userId, msg);
}

async function tryLink(env: Env, db: SupabaseClient, waId: string, code: string): Promise<void> {
  const failKey = `wa:linkfail:${await sha256Hex(waId)}`;
  const fails = Number((await env.STATE.get(failKey)) ?? "0");
  if (fails >= LINK_FAIL_LIMIT) {
    await sendReply(env, waId, "बहुत बार गलत कोड भेजा गया है। एक घंटे बाद फिर कोशिश करें।");
    return;
  }

  const codeHash = await hashLinkCode(code);
  const rows = await db.select<{ user_id: string; expires_at: string }>(
    "whatsapp_link_codes",
    `code_hash=eq.${codeHash}&select=user_id,expires_at`,
  );
  const row = rows[0];
  if (!row || Date.parse(row.expires_at) < Date.now()) {
    await env.STATE.put(failKey, String(fails + 1), { expirationTtl: LINK_FAIL_TTL_SECONDS });
    await sendReply(env, waId, "कोड गलत है या खत्म हो गया है। ऐप में नया कोड बनाएँ।");
    return;
  }

  // Ek number ek hi account se jude; ek account ek hi number se.
  await db.delete("whatsapp_links", `user_id=eq.${row.user_id}`);
  await db.delete("whatsapp_links", `wa_id=eq.${waId}`);
  await db.insert("whatsapp_links", { wa_id: waId, user_id: row.user_id });
  await db.delete("whatsapp_link_codes", `code_hash=eq.${codeHash}`);
  await env.STATE.delete(failKey);
  await sendReply(env, waId, "WhatsApp जुड़ गया है। अब यहीं टेक्स्ट, फोटो या वॉइस भेजें।");
}

// Ek user ke message ka jawab: limits, input (text/voice/image), model, usage log, reply.
async function answerForUser(env: Env, db: SupabaseClient, userId: string, msg: InboundMessage): Promise<void> {
  try {
    await assertChatAllowance(db, userId);
    const userCtx = await loadUserContext(db, { id: userId, email: null, phone: msg.waId } satisfies AuthUser);
    if (userCtx.plan.dailyTokens > 0 && userCtx.tokensUsedToday >= userCtx.plan.dailyTokens) {
      await sendReply(env, msg.waId, "आज की सीमा पूरी हो गई है। कल फिर कोशिश करें।");
      return;
    }

    let question = "";
    let agentInstructions: string | null = null;
    let visionImage: { mimeType: "image/jpeg" | "image/png" | "image/webp"; base64: string } | null = null;
    let visionQuestion = "";

    if (msg.kind === "text") {
      const parsed = await pickAgent(db, userId, msg.text ?? "");
      question = parsed.question;
      agentInstructions = parsed.instructions;
    } else if (msg.kind === "audio" && msg.mediaId) {
      const media = await downloadMedia(env, msg.mediaId);
      assertAudioAllowed(msg.mimeType ?? media.mimeType ?? "audio/ogg", media.bytes.byteLength);
      const out = await transcribeWithFallback(env, {
        audio: media.bytes,
        mimeType: msg.mimeType ?? media.mimeType ?? "audio/ogg",
        language: userCtx.language === "en" ? "en" : "hi",
        signal: AbortSignal.timeout(60_000),
      });
      const seconds = out.durationSeconds;
      await logUsage(db, {
        userId,
        requestId: `wa:${msg.messageId}`,
        feature: "whatsapp_voice",
        provider: "groq",
        model: out.model,
        inputTokens: 0,
        outputTokens: 0,
        costInr: (seconds / 3600) * 0.04 * USD_TO_INR,
      });
      question = out.text.trim();
      if (!question) {
        await sendReply(env, msg.waId, "आवाज़ साफ़ सुनाई नहीं दी। दोबारा भेजें।");
        return;
      }
    } else if (msg.kind === "image" && msg.mediaId) {
      const media = await downloadMedia(env, msg.mediaId);
      const mime = (msg.mimeType ?? media.mimeType ?? "").toLowerCase();
      if (!IMAGE_MIME.has(mime)) {
        await sendReply(env, msg.waId, "सिर्फ JPG, PNG या WEBP तस्वीर समझ सकता हूँ।");
        return;
      }
      visionImage = { mimeType: mime as "image/jpeg" | "image/png" | "image/webp", base64: toBase64(media.bytes) };
      visionQuestion = (msg.caption ?? "").trim() || "इस तस्वीर में क्या है? आसान भाषा में समझाएँ।";
    } else {
      await sendReply(env, msg.waId, "अभी सिर्फ टेक्स्ट, फोटो और वॉइस समझ सकता हूँ।");
      return;
    }

    if (visionImage) {
      const out = await askImageWithOpenRouter(env, { question: visionQuestion, image: visionImage });
      await logUsage(db, {
        userId,
        requestId: `wa:${msg.messageId}`,
        feature: "whatsapp_vision",
        provider: "openrouter",
        model: out.model,
        inputTokens: 0,
        outputTokens: 0,
        costInr: VISION_COST_INR_ESTIMATE,
      });
      await sendReply(env, msg.waId, out.text);
      return;
    }

    if (!question) {
      await sendReply(env, msg.waId, "कुछ लिखकर भेजें।");
      return;
    }

    const config = loadConfig(env);
    const budget = await assertBudget(env, db, config, { feature: "chat", isFreePlan: userCtx.plan.plan === "free" });
    const routed = await routeChat(env, db, {
      planName: userCtx.plan.plan,
      budget,
      hindi: userCtx.language !== "en",
      preferTier: "standard",
      request: {
        messages: [
          { role: "system", content: systemPrompt(userCtx.language, agentInstructions) },
          { role: "user", content: question },
        ],
        maxOutputTokens: userCtx.plan.maxOutputTokens,
        signal: AbortSignal.timeout(60_000),
      },
    });

    let answer = "";
    let inputTokens = 0;
    let outputTokens = 0;
    for await (const chunk of routed.stream) {
      if (chunk.type === "text") answer += chunk.text;
      else {
        inputTokens = chunk.inputTokens;
        outputTokens = chunk.outputTokens;
      }
    }

    await logUsage(db, {
      userId,
      requestId: `wa:${msg.messageId}`,
      feature: "chat",
      provider: routed.provider,
      model: routed.model,
      inputTokens,
      outputTokens,
      costInr: estimateCostInr(routed.entry, inputTokens, outputTokens, USD_TO_INR),
    });

    const text = answer.trim();
    await sendReply(env, msg.waId, text || "अभी जवाब नहीं बन पाया। दोबारा पूछें।");
  } catch (err) {
    const userText = err instanceof ApiError ? err.message : err instanceof AudioInputError ? err.message : null;
    logEvent("whatsapp_answer_failed", { kind: msg.kind, error_name: errName(err), code: err instanceof ApiError ? err.code : null });
    await sendReply(env, msg.waId, userText ?? "अभी जवाब नहीं बन पाया। थोड़ी देर बाद फिर भेजें।");
  }
}

// "@agentname sawal" par us custom agent ki instructions; naam na mile to poora text sawal.
async function pickAgent(
  db: SupabaseClient,
  userId: string,
  text: string,
): Promise<{ question: string; instructions: string | null }> {
  const m = /^\s*@(\S+)\s+([\s\S]+)$/.exec(text);
  if (!m) return { question: text.trim(), instructions: null };
  const wanted = (m[1] ?? "").toLowerCase();
  const agents = await listCustomAgents(db, userId);
  const agent = agents.find((a) => a.name.toLowerCase() === wanted);
  if (!agent) return { question: text.trim(), instructions: null };
  return { question: (m[2] ?? "").trim(), instructions: agent.instructions };
}

function systemPrompt(language: "hi" | "hinglish" | "en", agentInstructions: string | null): string {
  const langRule =
    language === "en"
      ? "Reply in English."
      : language === "hinglish"
        ? "Reply in Hinglish (Roman Hindi)."
        : "उपयोगकर्ता की भाषा में जवाब दो; हिन्दी डिफ़ॉल्ट है।";
  const base =
    "तुम Sthamly हो। WhatsApp पर छोटे, साफ़ जवाब दो। मार्कडाउन टेबल या भारी फॉर्मेटिंग मत करो। " + langRule;
  return agentInstructions ? `${base}\n\nइस एजेंट की भूमिका:\n${agentInstructions}` : base;
}

async function logUsage(
  db: SupabaseClient,
  u: {
    userId: string;
    requestId: string;
    feature: string;
    provider: string;
    model: string;
    inputTokens: number;
    outputTokens: number;
    costInr: number;
  },
): Promise<void> {
  try {
    await db.insert("usage_logs", {
      user_id: u.userId,
      request_id: u.requestId,
      feature: u.feature,
      provider: u.provider,
      model: u.model,
      input_tokens: u.inputTokens,
      output_tokens: u.outputTokens,
      estimated_cost_inr: Number(u.costInr.toFixed(4)),
    });
  } catch (err) {
    logEvent("whatsapp_usage_log_failed", { feature: u.feature, error_name: errName(err) });
  }
}

// ---- Login ke saath wale endpoints ----

export async function handleWhatsappAccount(request: Request, env: Env): Promise<Response> {
  let user: AuthUser;
  try {
    user = await authenticate(request, env);
  } catch {
    return json(401, { error: { code: "unauthenticated", message: "Login zaroori hai।" } });
  }
  const db = createSupabase(env);
  const { pathname } = new URL(request.url);

  if (request.method === "GET" && pathname === "/api/whatsapp/status") {
    const rows = await db.select<{ wa_id: string }>("whatsapp_links", `user_id=eq.${user.id}&select=wa_id`);
    const linked = rows[0] !== undefined;
    // Poora number nahi, sirf aakhri 4 ank.
    return json(200, { linked, last4: linked ? rows[0]!.wa_id.slice(-4) : null });
  }

  if (request.method === "POST" && pathname === "/api/whatsapp/link-code") {
    if (!UUID_RE.test(user.id)) return json(400, { error: { code: "invalid_request", message: "User galat hai।" } });
    const code = generateLinkCode();
    const hash = await hashLinkCode(code);
    await db.delete("whatsapp_link_codes", `user_id=eq.${user.id}`);
    const expiresAt = new Date(Date.now() + LINK_CODE_TTL_MS).toISOString();
    await db.insert("whatsapp_link_codes", { code_hash: hash, user_id: user.id, expires_at: expiresAt });
    return json(200, { code, expires_at: expiresAt });
  }

  if (request.method === "DELETE" && pathname === "/api/whatsapp/link") {
    await db.delete("whatsapp_links", `user_id=eq.${user.id}`);
    return json(200, { ok: true });
  }

  return json(404, { error: { code: "invalid_request", message: "रास्ता नहीं मिला।" } });
}
