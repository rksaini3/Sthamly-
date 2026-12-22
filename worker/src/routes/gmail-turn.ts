// Sthamly worker: Gmail jude user ke chat message par tool-planner. Tool na chune to null (normal chat chalegi).
// Email bhejna sirf user ki pushti ke baad hota hai (/api/apps/actions/confirm).

// Sirf email jaise shabd hon to hi Gmail check hota hai, har message par extra call nahi.
const GMAIL_HINT = /(ईमेल|इमेल|मेल|जीमेल|इनबॉक्स|email|e-mail|mail|gmail|inbox)/i;

export function looksLikeGmail(message: string): boolean {
  return GMAIL_HINT.test(message);
}

import type { Env } from "../env";
import type { SupabaseClient } from "../supabase";
import { createSseResponse } from "../sse";
import { grantTopupCredits, spendCredits } from "../credits";
import { executeComposioTool, listActiveToolkits } from "../composio/connections";
import {
  GMAIL_CREDITS,
  GMAIL_MODEL,
  GMAIL_TOOL_DEFS,
  askModelWithTools,
  storePending,
  takePending,
  validEmailArgs,
} from "../composio/gmailAgent";
import { ApiError } from "../errors";
import { APP_CREDITS, takeAppAction } from "../composio/toolLoop";
import { getMcpSession } from "../composio/mcpSession";
import { callMcpTool } from "../composio/mcpClient";

const SYSTEM =
  "तुम Sthamly के सहायक हो। अगर user ईमेल भेजने या अपना Gmail पढ़ने को कहे, तभी tool चुनो। बाकी सवालों पर कोई tool मत चुनो।";

// MCP result ke content (text blocks) se app ka chhota message. Nahi mile to khaali.
export function toolMessage(data: unknown): string {
  const content = (data as { content?: unknown } | null)?.content ?? data;
  const parts = Array.isArray(content) ? content : [content];
  const texts = parts
    .map((p) => (p && typeof p === "object" && typeof (p as { text?: unknown }).text === "string" ? (p as { text: string }).text : ""))
    .filter((t) => t.length > 0);
  const joined = texts.join(" ").replace(/\s+/g, " ").trim();
  return Array.from(joined).slice(0, 160).join("");
}

function doneMeta(traceId: string) {
  return {
    request_id: traceId,
    provider: "groq",
    model: GMAIL_MODEL,
    input_tokens: 0,
    output_tokens: 0,
    finish_reason: "stop" as const,
  };
}

function textReply(traceId: string, text: string): Response {
  return createSseResponse(async (send) => {
    await send({ event: "delta", data: { text } });
    await send({ event: "done", data: doneMeta(traceId) });
  }, traceId);
}

// Gmail connected ho aur model ne email ka tool chuna ho, tabhi ye Response lautata hai.
function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json; charset=utf-8" } });
}

// POST /api/apps/actions/confirm  {action_id}  : draft bhejta hai (5 credits, galti par wapas)
// POST /api/apps/actions/cancel   {action_id}  : draft hata deta hai
export async function handleActions(
  request: Request,
  env: Env,
  userId: string,
  db: SupabaseClient,
): Promise<Response> {
  if (request.method !== "POST") throw new ApiError("invalid_request");
  const body = (await request.json().catch(() => null)) as { action_id?: unknown } | null;
  const id = typeof body?.action_id === "string" ? body.action_id : "";
  if (!/^[0-9a-f-]{36}$/i.test(id)) throw new ApiError("invalid_request");

  if (new URL(request.url).pathname.endsWith("/cancel")) {
    // Connected app ka kaam ho to uska draft hatao; warna email ka. Sahi message dono ke liye.
    const appDraft = await takeAppAction(env.STATE, id, userId);
    if (appDraft) return json({ ok: true, message: "काम रद्द कर दिया गया।" });
    await takePending(env.STATE, id, userId);
    return json({ ok: true, message: "ईमेल रद्द कर दिया गया।" });
  }

  const generic = await takeAppAction(env.STATE, id, userId);
  if (generic) {
    if (!env.COMPOSIO_API_KEY) return json({ ok: false, message: "यह सुविधा अभी सेट-अप नहीं हुई है।" });
    const paidApp = await spendCredits(db, userId, APP_CREDITS, `app_run:${id}`);
    if (!paidApp) return json({ ok: false, message: "इस काम के लिए क्रेडिट कम हैं।" });
    const session = await getMcpSession(env.STATE, userId, env.COMPOSIO_API_KEY);
    const runApp = session
      ? await callMcpTool(session, generic.tool, generic.arguments)
      : { ok: false, data: null, error: "no_session" };
    if (!runApp.ok) {
      await grantTopupCredits(db, userId, APP_CREDITS, `app_refund:${id}`);
      // App ka apna message (jaise "title missing") log mein aur user ko, chhota karke. Token ya data nahi.
      const reason = toolMessage(runApp.data);
      console.error(JSON.stringify({ event: "app_action_failed", tool: generic.tool, error: runApp.error, detail: reason.slice(0, 200) }));
      return json({
        ok: false,
        message:
          "काम नहीं हो सका। क्रेडिट वापस जोड़ दिए गए हैं।" + (reason ? ` (${reason})` : ""),
      });
    }
    return json({ ok: true, message: "काम पूरा हो गया।" });
  }

  const draft = await takePending(env.STATE, id, userId);
  if (!draft) return json({ ok: false, message: "यह ड्राफ्ट अब मौजूद नहीं है। फिर से लिखें।" });
  if (!env.COMPOSIO_API_KEY) return json({ ok: false, message: "यह सुविधा अभी सेट-अप नहीं हुई है।" });

  const paid = await spendCredits(db, userId, GMAIL_CREDITS, `gmail_send:${id}`);
  if (!paid) return json({ ok: false, message: "इस काम के लिए क्रेडिट कम हैं।" });

  const run = await executeComposioTool(
    "GMAIL_SEND_EMAIL",
    userId,
    { recipient_email: draft.to, subject: draft.subject, body: draft.body },
    env.COMPOSIO_API_KEY,
  );
  if (!run.ok) {
    await grantTopupCredits(db, userId, GMAIL_CREDITS, `gmail_refund:${id}`);
    return json({ ok: false, message: "ईमेल नहीं भेजा जा सका। क्रेडिट वापस जोड़ दिए गए हैं।" });
  }
  return json({ ok: true, message: `ईमेल ${draft.to} को भेज दिया गया।` });
}
