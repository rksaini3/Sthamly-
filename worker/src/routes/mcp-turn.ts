// Sthamly worker: chat ka app kaam Composio ke MCP tools se. Har catalog app isi se chalta hai.
// Model meta tools chunta hai (search, execute, connect). Likhne wale kaam pe confirm card aata hai.

import type { Env } from "../env";
import type { SupabaseClient } from "../supabase";
import { createSseResponse } from "../sse";
import { grantTopupCredits, spendCredits } from "../credits";
import { askModelWithTools, GMAIL_MODEL } from "../composio/gmailAgent";
import { getMcpSession } from "../composio/mcpSession";
import { callMcpTool, listMcpTools, type McpTool } from "../composio/mcpClient";
import {
  APP_CREDITS,
  TOOLKIT_ALIASES,
  connectionStatusText,
  isConnectionStatusAsk,
  hasActionHint,
  isWriteTool,
  looksLikeAppTask,
  mentionedToolkits,
  storeAppAction,
} from "../composio/toolLoop";
import { listActiveToolkits } from "../composio/connections";
import { catalogMentions, getCatalog } from "../composio/catalog";
import { classifyAppIntent } from "../composio/appIntent";
import { describeAction, describeToolAction, detectLang, normalizeWriteArgs, toolItems, type Lang } from "../composio/describeAction";

const MAX_STEPS = 12;
const RESULT_CHARS = 12000;
const SEARCH = "COMPOSIO_SEARCH_TOOLS";
const EXECUTE = "COMPOSIO_MULTI_EXECUTE_TOOL";
const CONNECT = "COMPOSIO_MANAGE_CONNECTIONS";
const SCHEMAS = "COMPOSIO_GET_TOOL_SCHEMAS";
const SYSTEM =
  "तुम Sthamly के सहायक हो। user के app से जुड़े काम के लिए: पहले COMPOSIO_SEARCH_TOOLS से सही tool खोजो, " +
  "अगर किसी tool का पूरा schema न मिले तो COMPOSIO_GET_TOOL_SCHEMAS से लो, फिर COMPOSIO_MULTI_EXECUTE_TOOL से उसे चलाओ। अगर app जुड़ा नहीं है तो COMPOSIO_MANAGE_CONNECTIONS से connect link दो। " +
  "सामान्य सवाल पर कोई tool मत चुनो। " +
  "जो ऐप user के जुड़े हुए ऐप की सूची में है, उसके लिए COMPOSIO_MANAGE_CONNECTIONS कभी मत चलाओ; सीधे काम करो। " +
  "अगर user गिनती या पूरी सूची माँगे (जैसे 'कितने email आए', 'मेरे events दिखाओ'), तो tool को सही filter दो, नतीजे पेज-दर-पेज लो जब तक सब न मिलें (या 100 तक), " +
  "फिर सही संख्या और साफ़ सूची दो। सिर्फ़ एक आइटम पर जवाब मत रोको। जब काम पूरा हो जाए तो tool मत चुनो, सीधे user की भाषा में जवाब दो। " +
  "पढ़ने, गिनने, देखने या ढूँढने के काम में सिर्फ़ read tools (GET/LIST/FETCH/SEARCH) चलाओ; कुछ भेजना, लिखना, बनाना या बदलना तभी जब user साफ़ कहे। 'क्या लिखा है' का मतलब पढ़ना है। " +
  "अगर user एक से ज़्यादा काम कहे (जैसे 'Gmail में पहला message बताओ और sheet में लिख दो'), तो सारे काम करो: पहले पढ़ने वाला काम चलाओ, फिर लिखने वाला। एक काम करके या सवाल पूछकर मत रुको। " +
  "user से कभी spreadsheet ID, URL, फ़ाइल ID या कोई technical जानकारी मत माँगो। उसे tool से खुद खोजो (जैसे Drive/Sheets की सूची में नाम से)। " +
  "अगर user ने कोई खास sheet/doc/फ़ाइल नहीं बताई, तो नई sheet/doc बनाओ (सही नाम के साथ) और उसी में काम करो, फिर बताओ कि कौन सी बनी। " +
  "'आज' का मतलब आज की तारीख (IST) है, पूरे इनबॉक्स या सारे समय का नहीं। अगर tool का count 'estimate' या अंदाज़ा हो तो उसे पक्की गिनती मत बताओ; आइटम खुद गिनो।";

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

// System prompt mein user ke jude hue apps ki list, taaki model unhe "unavailable" na samjhe.
export function buildSystem(toolkits: string[], now: Date = new Date(), lang: Lang = "hi"): string {
  const list = toolkits.length > 0 ? toolkits.join(", ") : "कोई नहीं";
  return `${SYSTEM}\nUser ke जुड़े हुए ऐप: ${list}। अगर ऐप इस सूची में है तो उसे जुड़ा मानो और उसी से काम करो।`
    + `\nआज की तारीख (IST): ${todayIst(now)}। "आज", "कल", "परसों" इसी तारीख से गिनो और पूरी तारीख (YYYY-MM-DD) tool को दो।`
    + `\n${contentLangRule(lang)}`;
}

// Calendar event ka naam, email ka subject/body user ki bhasha mein hi likho.
export function contentLangRule(lang: Lang): string {
  return lang === "en"
    ? "The user writes in English. Write calendar event titles, email subjects and bodies in English, with clear dates and times (for example 'Dentist appointment, 20 December, 10:00 AM')."
    : "User hindi mein likhta hai. Calendar event ka naam, email ka subject aur body hindi (Devanagari) mein likho, saaf tareekh aur samay ke saath (jaise 'डेंटिस्ट अपॉइंटमेंट, 20 दिसंबर, सुबह 10 बजे'). Angrezi mein mat likho.";
}

const CONFIRM_TEXT: Record<Lang, string> = {
  hi: "चलाने से पहले विवरण जाँचें और पुष्टि करें।",
  en: "Please check the details and confirm before it runs.",
};

// Aaj ki tareekh IST mein (YYYY-MM-DD), taaki "कल" sahi din par jaaye.
export function todayIst(now: Date = new Date()): string {
  return new Date(now.getTime() + 5.5 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

// Execute ke arguments mein jo tool slugs hain, unme se koi likhne wala ho to true.
export function executeHasWrite(args: unknown): boolean {
  const text = JSON.stringify(args ?? {});
  // Model kabhi "tools" ko JSON string bhejta hai: tab quotes escape hote hain (\"tool_slug\"). Dono shape pakdo.
  const found = [...text.matchAll(/\\?"(?:tool_slug|slug|tool|tool_name)\\?"\s*:\s*\\?"([A-Za-z0-9_]+)\\?"/g)].map((m) => m[1] ?? "");
  const parsed = args && typeof args === "object" ? toolItems(args as Record<string, unknown>).map((i) => i.slug) : [];
  const slugs = [...new Set([...found, ...parsed])].filter((x) => /_/.test(x));
  if (slugs.length === 0) return true; // slug na mile to surakshit side: confirm
  return slugs.some((s) => isWriteTool(s));
}

// Model ne user se ID/URL maangi? App ke kaam mein ye galat hai: tool se khud khojna ya naya banana chahiye.
export function asksForIdentifier(text: string): boolean {
  return /(spreadsheet[\s_-]*id|sheet[\s_-]*id|file[\s_-]*id|document[\s_-]*id|\bID\b|\bURL\b|\bलिंक\b.*(दें|दे दें|चाहिए)|आईडी|आई-?डी|यूआरएल|यू\.?आर\.?एल)/i.test(text) &&
    /(चाहिए|दें|दे दें|भेजें|बताएं|बताइए|provide|share|send|give|need)/i.test(text);
}

// Message mein jin apps ka naam hai, wo sab pehle se jude hain?
export function connectedAlready(mentioned: string[], connected: string[]): boolean {
  return mentioned.length > 0 && mentioned.every((m) => connected.includes(m));
}

// App wala kaam shuru to hua par pakka nahi hua: normal chat ko nahi jaane dete (wo jhooth bol sakti hai).
function appFailure(traceId: string, reason: string): Response {
  console.log(JSON.stringify({ event: "mcp_turn_failed", reason, traceId }));
  return textReply(traceId, `जुड़े हुए ऐप से यह काम अभी पूरा नहीं हो पाया। एक बार फिर लिखें, और ऐप का नाम साफ़ लिखें (जैसे: Google Calendar में ...)। [कोड: ${reason}]`);
}

export async function tryMcpTurn(
  env: Env,
  db: SupabaseClient,
  userId: string,
  message: string,
  traceId: string,
  // Agent ke chune apps. null = sab apps; khaali = koi app nahi (raasta band).
  allowedApps: string[] | null = null,
): Promise<Response | null> {
  const apiKey = env.COMPOSIO_API_KEY;
  if (!apiKey) return null;
  if (allowedApps !== null && allowedApps.length === 0) return null;

  let toolkits: string[];
  try {
    toolkits = await listActiveToolkits(userId, apiKey);
  } catch {
    toolkits = [];
  }
  if (allowedApps !== null) toolkits = toolkits.filter((t) => allowedApps.includes(t));
  // App ki list na mile to alias (कैलेंडर, ईमेल...) se pehchan karte hain, taaki kaam na ruke.
  // Agent ke saath: chune hue apps hi pehchane jaayein, chahe abhi judey ho ya nahi (connect link ke liye).
  // Jude hue apps + sabhi jaane-pehchane app naam: taaki judaa na hua app (jaise Gmail) bhi pehchana jaaye.
  const baseMentionable = allowedApps !== null ? allowedApps : [...new Set([...toolkits, ...Object.keys(TOOLKIT_ALIASES)])];
  // Koi bhi app (Shopify, Zoom, Slack...): naam Composio ki popular list mein mile to pehchano, taaki connect link ya kaam chale.
  // Sirf kaam wale sandesh par aur sirf agent-bina chat mein, taaki "Stripe kya hai?" jaisa sawal connect link na bane.
  let catalogExtra: string[] = [];
  if (allowedApps === null && hasActionHint(message)) {
    try {
      const catalog = await getCatalog(env.STATE, apiKey);
      catalogExtra = catalogMentions(message, catalog, new Set(baseMentionable));
    } catch {
      catalogExtra = [];
    }
  }
  const mentionable = [...baseMentionable, ...catalogExtra];
  const matchNames = mentionable;
  // "jud gaya hai ki nahi?": jude apps ki asli list se seedha jawab, model par nirbhar nahi.
  if (isConnectionStatusAsk(message)) {
    const asked = mentionedToolkits(message, mentionable);
    return textReply(traceId, connectionStatusText(asked, toolkits, detectLang(message)));
  }
  // Jude hue apps hain to model khud tay karta hai (shabdon ki list par nahi). Model na chale to shabd wali pehchan.
  // Instant apps (jo connect nahi hote) ke liye shabd wali pehchan hi rahegi.
  let isAppTask = looksLikeAppTask(message, matchNames);
  if (toolkits.length > 0) {
    const decided = await classifyAppIntent(env, message, toolkits);
    if (decided !== null) isAppTask = decided || mentionedToolkits(message, toolkits).length > 0 || catalogExtra.length > 0;
  }
  if (!isAppTask) return null;

  // Agent ke liye session bhi usi app-list tak seemit: model bahar ke app ka tool na chala sake.
  const session = await getMcpSession(env.STATE, userId, apiKey, fetch, allowedApps ?? undefined);
  if (!session) {
    // App jude hain aur user ne unka naam liya: chup chaap normal chat na jaaye (wo "access nahi" bolti hai).
    // App ka naam (Sheets, Gmail...) liya hai to document wala raasta nahi, saaf jawab. Naam na ho to normal chat.
    if (mentionedToolkits(message, mentionable).length > 0) {
      return textReply(traceId, "जुड़े हुए ऐप से अभी संपर्क नहीं हो पाया। थोड़ी देर बाद फिर से लिखें।");
    }
    return null;
  }
  const tools: McpTool[] = await listMcpTools(session);
  const byName = new Map(tools.map((t) => [t.name, t]));
  const defs = tools
    .filter((t) => t.name === SEARCH || t.name === SCHEMAS || t.name === EXECUTE || t.name === CONNECT)
    .map((t) => ({ type: "function", function: { name: t.name, description: t.description || t.name, parameters: t.inputSchema } }));
  if (!byName.has(SEARCH)) return null;

  const lang = detectLang(message);
  const messages: Array<{ role: "system" | "user" | "assistant"; content: string }> = [
    { role: "system", content: buildSystem(toolkits, new Date(), lang) },
    { role: "user", content: message },
  ];

  // Pehla kadam hum khud chalate hain: app ke tools ki khoj. Model ke forced tool choice par nirbhar nahi.
  try {
    const found = await callMcpTool(session, SEARCH, { queries: [{ use_case: message.slice(0, 500) }] });
    if (!found.ok) return appFailure(traceId, "search_not_ok");
    messages.push({ role: "user", content: `ऐप टूल खोज का नतीजा: ${JSON.stringify(found.data).slice(0, RESULT_CHARS)}` });
  } catch {
    return appFailure(traceId, "search_error");
  }

  let failures = 0;
  let nudged = false;
  let connectNudged = false;
  let paidForExecute = false;
  let executedOk = false;
  let lastData: unknown = null;
  // Kuch hath na laga: agar credit kate the to wapas, aur saaf message.
  const giveUp = async (): Promise<Response> => {
    if (paidForExecute && !executedOk) {
      await grantTopupCredits(db, userId, APP_CREDITS, `mcp_refund:${traceId}`);
      return textReply(traceId, "App से जानकारी नहीं मिल पाई। क्रेडिट वापस जोड़ दिए गए हैं।");
    }
    return textReply(traceId, "काम पूरा नहीं हो सका। फिर से लिखें।");
  };
  for (let step = 0; step < MAX_STEPS; step++) {
    let decision;
    try {
      decision = await askModelWithTools(env, messages, defs);
    } catch (err) {
      const why = err instanceof Error ? err.message.slice(0, 140) : "unknown";
      return step === 0 ? appFailure(traceId, `model_error ${why}`) : textReply(traceId, "काम पूरा नहीं हो सका। फिर से लिखें।");
    }
    const name = decision.toolName;
    if (!name || !byName.has(name) || !decision.toolArgs || typeof decision.toolArgs !== "object") {
      // Pehle kadam par tool nahi chuna: normal chat "access nahi" likhti hai, isliye saaf message dete hain.
      if (step === 0) {
        // User ne kisi app ka naam hi nahi liya aur model ne tool nahi chuna: ye app ka kaam tha hi nahi, normal chat chale.
        if (mentionedToolkits(message, mentionable).length === 0) return null;
        // Model ne tool nahi chuna par seedha jawab diya: wahi dikhao, error nahi.
        if (decision.content) return textReply(traceId, decision.content);
        return appFailure(traceId, "model_no_tool");
      }
      // Model ne ID/URL maangi: ek baar ruk kar wapas bhejo, ki khud khoje ya naya banaye.
      if (decision.content && !nudged && !executedOk && asksForIdentifier(decision.content)) {
        nudged = true;
        messages.push({ role: "assistant", content: decision.content.slice(0, 1500) });
        messages.push({
          role: "user",
          content: "user से ID, URL या कोई जानकारी मत माँगो। tool से खुद खोजो; अगर कोई खास sheet/doc नहीं बताई तो नई बनाओ। पहले पढ़ने वाला काम करो, फिर लिखने वाला।",
        });
        continue;
      }
      if (decision.content) return textReply(traceId, decision.content);
      if (executedOk) return textReply(traceId, await summarize(env, message, lastData));
      return await giveUp();
    }
    const args = decision.toolArgs as Record<string, unknown>;

    if (name === CONNECT && mentionedToolkits(message, mentionable).length === 0) {
      // User ne kisi app ka naam nahi liya: "ऐप जोड़ो" ka link nahi dikhana, normal chat chalegi.
      return null;
    }
    // Model ne jude hue app ke liye "connect" chuna: link ka kaam nahi, app pehle se jud chuka hai. Wapas bhejo ki kaam kare.
    if (name === CONNECT && connectedAlready(mentionedToolkits(message, mentionable), toolkits) && !connectNudged) {
      connectNudged = true;
      messages.push({ role: "assistant", content: `tool ${name} args: ${JSON.stringify(args).slice(0, 500)}` });
      messages.push({
        role: "user",
        content: `ये ऐप पहले से जुड़े हैं (${mentionedToolkits(message, mentionable).join(", ")})। COMPOSIO_MANAGE_CONNECTIONS मत चलाओ। COMPOSIO_SEARCH_TOOLS के नतीजे से सही tool लेकर COMPOSIO_MULTI_EXECUTE_TOOL से काम करो।`,
      });
      continue;
    }
    if (name === CONNECT) {
      const res = await callMcpTool(session, name, args);
      const link = findUrl(res.data);
      // Saaf batao ki kaunsa app, kis kaam ke liye, aur ki yeh sirf ek baar judega.
      const appName = mentionedToolkits(message, mentionable)[0] ?? "ऐप";
      return textReply(
        traceId,
        link
          ? `${appName} को इस काम के लिए जोड़ना होगा। यह लिंक खोलें: ${link}\nयह सिर्फ़ एक बार जुड़ेगा। जुड़ने के बाद अगली बार लिंक नहीं माँगा जाएगा।`
          : "ऐप जोड़ने की जानकारी नहीं मिल पाई। फिर से कोशिश करें।",
      );
    }

    if (name === EXECUTE && executeHasWrite(args)) {
      // Likhne wala kaam: pehle card, "करें" ke baad hi chalega. Arguments pehle saaf karte hain.
      const cleanArgs = normalizeWriteArgs(args);
      const actionId = await storeAppAction(env.STATE, { userId, tool: EXECUTE, arguments: cleanArgs });
      return createSseResponse(async (send) => {
        const summary = describeAction(cleanArgs, lang);
        await send({
          event: "confirm_required",
          data: { action_id: actionId, tool: EXECUTE, connector: "composio", arguments: cleanArgs, summary: [summary.title, ...summary.lines], lang },
        });
        await send({ event: "delta", data: { text: CONFIRM_TEXT[lang] } });
        await send({ event: "done", data: doneMeta(traceId) });
      }, traceId);
    }

    // Seedha likhne wala tool (EXECUTE ke bahar): bhi pehle pushti, bina pushti ke kuch nahi chalega.
    if (!name.startsWith("COMPOSIO_") && isWriteTool(name)) {
      const actionId = await storeAppAction(env.STATE, { userId, tool: name, arguments: args });
      const summary = describeToolAction(name, args, lang);
      return createSseResponse(async (send) => {
        await send({
          event: "confirm_required",
          data: { action_id: actionId, tool: name, connector: "composio", arguments: args, summary: [summary.title, ...summary.lines], lang },
        });
        await send({ event: "delta", data: { text: CONFIRM_TEXT[lang] } });
        await send({ event: "done", data: doneMeta(traceId) });
      }, traceId);
    }

    // Read kaam ya search: EXECUTE ke credits sirf ek baar (paging par dobara nahi).
    if (name === EXECUTE && !paidForExecute) {
      const paid = await spendCredits(db, userId, APP_CREDITS, `mcp_read:${traceId}`);
      if (!paid) return textReply(traceId, "इस काम के लिए क्रेडिट कम हैं।");
      paidForExecute = true;
    }
    const res = await callMcpTool(session, name, args);
    if (!res.ok && name === EXECUTE) failures += 1;
    if (!res.ok && name === EXECUTE && failures > 2) {
      // Model ko 2 baar sudharne ka mauka mil chuka: ab haar maano.
      return await giveUp();
    }
    if (name === EXECUTE && res.ok) {
      executedOk = true;
      lastData = res.data;
    }
    // Nateeja model ko wapas: wo agla tool (paging, schema, doosra app) chun sakta hai ya jawab de sakta hai.
    messages.push({ role: "assistant", content: `tool ${name} args: ${JSON.stringify(args).slice(0, 1500)}` });
    messages.push({ role: "user", content: `नतीजा${res.ok ? "" : " (गलती)"}: ${JSON.stringify(res.data ?? res.error).slice(0, RESULT_CHARS)}` });
  }
  // Kadam khatam: jo data mila usse jawab do.
  if (executedOk) return textReply(traceId, await summarize(env, message, lastData));
  return await giveUp();
}

async function summarize(env: Env, question: string, data: unknown): Promise<string> {
  try {
    const out = await askModelWithTools(
      env,
      [
        { role: "system", content: "नीचे app से मिला डेटा है। user की भाषा में छोटा और साफ़ जवाब दो। कोई tool मत चुनो।" },
        { role: "user", content: `सवाल: ${question}\nडेटा: ${JSON.stringify(data).slice(0, 8000)}` },
      ],
      [],
    );
    if (out.content) return out.content;
  } catch {
    // jawab na bane to bhi kaam poora hai
  }
  return "काम हो गया।";
}

function findUrl(data: unknown): string | null {
  const m = JSON.stringify(data ?? "").match(/https:\/\/[^\s"\\]+/);
  return m ? m[0] : null;
}
