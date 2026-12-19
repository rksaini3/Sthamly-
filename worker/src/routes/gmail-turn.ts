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
export async function tryGmailTurn(
  env: Env,
  db: SupabaseClient,
  userId: string,
  message: string,
  traceId: string,
  // Agent ke chune apps. null = sab; agar gmail chuna nahi to email raasta band.
  allowedApps: string[] | null = null,
): Promise<Response | null> {
  if (!env.COMPOSIO_API_KEY || !looksLikeGmail(message)) return null;
  if (allowedApps !== null && !allowedApps.includes("gmail")) return null;

  let toolkits: string[];
  try {
    toolkits = await listActiveToolkits(userId, env.COMPOSIO_API_KEY);
  } catch {
    return null;
  }
  if (!toolkits.includes("gmail")) return null;

  // Email likhne/bhejne ka saaf sawal ho to tool zaroor chalega (model text na likhe).
  const wantsSend = /(ईमेल|इमेल|मेल|email|mail).*(लिख|भेज|send|write|draft|बनाओ|करो)|(लिख|भेज|send|write).*(ईमेल|इमेल|मेल|email|mail)/i.test(message);
  let decision;
  try {
    decision = await askModelWithTools(
      env,
      [{ role: "system", content: SYSTEM }, { role: "user", content: message }],
      GMAIL_TOOL_DEFS,
      undefined,
      wantsSend ? "send_email" : undefined,
    );
  } catch {
    return null;
  }

  if (decision.toolName === "send_email") {
    const draft = validEmailArgs(decision.toolArgs, userId);
    if (!draft) return textReply(traceId, "ईमेल का पता या संदेश सही नहीं लगा। कृपया फिर से लिखें।");
    const actionId = await storePending(env.STATE, draft);
    return createSseResponse(async (send) => {
      await send({
        event: "confirm_required",
        data: {
          action_id: actionId,
          tool: "gmail_send_email",
          connector: "gmail",
          arguments: { to: draft.to, subject: draft.subject, body: draft.body },
        },
      });
      await send({ event: "delta", data: { text: "भेजने से पहले ईमेल की जाँच करें और पुष्टि करें।" } });
      await send({ event: "done", data: doneMeta(traceId) });
    }, traceId);
  }

  if (decision.toolName === "fetch_emails") {
    const args = (decision.toolArgs ?? {}) as { query?: unknown; max_results?: unknown };
    const query = typeof args.query === "string" ? args.query.slice(0, 200) : "";
    const max = typeof args.max_results === "number" ? Math.min(10, Math.max(1, Math.floor(args.max_results))) : 5;

    const paid = await spendCredits(db, userId, GMAIL_CREDITS, `gmail_read:${traceId}`);
    if (!paid) return textReply(traceId, "इस काम के लिए क्रेडिट कम हैं।");

    const run = await executeComposioTool("GMAIL_FETCH_EMAILS", userId, { query, max_results: max }, env.COMPOSIO_API_KEY);
    if (!run.ok) {
      await grantTopupCredits(db, userId, GMAIL_CREDITS, `gmail_refund:${traceId}`);
      return textReply(traceId, "Gmail से ईमेल नहीं पढ़े जा सके। क्रेडिट वापस जोड़ दिए गए हैं।");
    }

    let summary = "ईमेल मिल गए हैं।";
    try {
      const out = await askModelWithTools(
        env,
        [
          { role: "system", content: "नीचे Gmail के ईमेल JSON में हैं। हर ईमेल की एक पंक्ति दो: भेजने वाला, विषय, तारीख़ और एक छोटी बात। सबसे नया पहले। सभी ईमेल शामिल करो, सिर्फ़ एक नहीं। user की भाषा में लिखो। कोई tool मत चुनो।" },
          { role: "user", content: JSON.stringify(run.data).slice(0, 8000) },
        ],
        [],
      );
      if (out.content) summary = out.content;
    } catch {
      // summary na bane to bhi ye kaam poora hai
    }
    return textReply(traceId, summary);
  }

  return null;
}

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
      return json({ ok: false, message: "काम नहीं हो सका। क्रेडिट वापस जोड़ दिए गए हैं।" });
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
