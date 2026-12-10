// Sthamly worker: connected app ke tools se chat ka jawab. Read seedha chalta hai, write pushti maangta hai.

import type { Env } from "../env";
import type { SupabaseClient } from "../supabase";
import { createSseResponse } from "../sse";
import { grantTopupCredits, spendCredits } from "../credits";
import { executeComposioTool, listActiveToolkits } from "../composio/connections";
import { askGroqWithTools, GMAIL_MODEL } from "../composio/gmailAgent";
import {
  APP_CREDITS,
  MAX_TOOLKITS,
  fetchToolkitTools,
  looksLikeAppTask,
  storeAppAction,
  toFunctionDefs,
  validAppArgs,
  type AppTool,
} from "../composio/toolLoop";

const SYSTEM =
  "तुम Sthamly के सहायक हो। user के कहने पर सही app tool चुनो, और arguments ठीक भरो। " +
  "अगर कोई tool ज़रूरी न हो, तो कोई tool मत चुनो।";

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

export async function tryAppTurn(
  env: Env,
  db: SupabaseClient,
  userId: string,
  message: string,
  traceId: string,
): Promise<Response | null> {
  const apiKey = env.COMPOSIO_API_KEY;
  if (!apiKey) return null;

  let toolkits: string[];
  try {
    toolkits = await listActiveToolkits(userId, apiKey);
  } catch {
    return null;
  }
  if (toolkits.length === 0 || !looksLikeAppTask(message, toolkits)) return null;

  // Sabse pehle wo toolkits jinke naam message mein hain; warna jo connected hain (limit ke andar).
  const lower = message.toLowerCase();
  const named = toolkits.filter((k) => lower.includes(k) || lower.includes(k.replace(/_/g, " ")));
  const chosen = (named.length > 0 ? named : toolkits).slice(0, MAX_TOOLKITS);

  const lists = await Promise.all(chosen.map((k) => fetchToolkitTools(k, apiKey)));
  const tools: AppTool[] = lists.flat();
  if (tools.length === 0) return null;
  const byName = new Map(tools.map((t) => [t.slug, t]));

  let decision;
  try {
    decision = await askGroqWithTools(
      env,
      [{ role: "system", content: SYSTEM }, { role: "user", content: message }],
      toFunctionDefs(tools),
    );
  } catch {
    return null;
  }
  const tool = decision.toolName ? byName.get(decision.toolName) : undefined;
  if (!tool) return null;

  const args = validAppArgs(decision.toolArgs);
  if (!args) return textReply(traceId, "इस काम के लिए जानकारी पूरी नहीं मिली। कृपया थोड़ा विस्तार से लिखें।");

  // Write tool: pehle card, user "करें" dabaye tab hi chalega.
  if (tool.write) {
    const actionId = await storeAppAction(env.STATE, { userId, tool: tool.slug, arguments: args });
    return createSseResponse(async (send) => {
      await send({
        event: "confirm_required",
        data: { action_id: actionId, tool: tool.slug, connector: (tool.slug.split("_")[0] ?? "app").toLowerCase(), arguments: args },
      });
      await send({ event: "delta", data: { text: "चलाने से पहले विवरण जाँचें और पुष्टि करें।" } });
      await send({ event: "done", data: doneMeta(traceId) });
    }, traceId);
  }

  // Read tool: credits pehle, fail par wapas.
  const paid = await spendCredits(db, userId, APP_CREDITS, `app_read:${traceId}`);
  if (!paid) return textReply(traceId, "इस काम के लिए क्रेडिट कम हैं।");

  const run = await executeComposioTool(tool.slug, userId, args, apiKey);
  if (!run.ok) {
    await grantTopupCredits(db, userId, APP_CREDITS, `app_refund:${traceId}`);
    return textReply(traceId, "App से जानकारी नहीं मिल पाई। क्रेडिट वापस जोड़ दिए गए हैं।");
  }

  let summary = "काम हो गया।";
  try {
    const out = await askGroqWithTools(
      env,
      [
        { role: "system", content: "नीचे app से मिला डेटा JSON में है। user की भाषा में छोटा और साफ़ जवाब दो। कोई tool मत चुनो।" },
        { role: "user", content: `सवाल: ${message}\nडेटा: ${JSON.stringify(run.data).slice(0, 8000)}` },
      ],
      [],
    );
    if (out.content) summary = out.content;
  } catch {
    // summary na bane to bhi kaam poora hai
  }
  return textReply(traceId, summary);
}
