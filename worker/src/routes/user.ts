// Sthamly AI Worker — user routes (Blueprint 3.0, section 6 "User" aur section 9 "Privacy")
// GET    /api/user/profile   profile aur plan ka haal
// PATCH  /api/user/profile   naam, bhasha, history aur memory ka toggle (addition: RLS mein user ko ye allowed hai)
// GET    /api/user/usage     aaj ka token use aur pichhle 30 din ka summary (cost user ko nahi dikhta)
// GET    /api/user/export    user ka poora data JSON mein (DPDP export)
// DELETE /api/user/data      conversations aur messages hatana (account nahi, sirf data)
// GET    /api/user/memories          सहेजी गई बातों की सूची
// POST   /api/user/memories          नई बात जोड़ना ({ content }); memory_enabled on होना ज़रूरी
// DELETE /api/user/memories/<id>     एक बात हटाना
// Har query user_id se filter hoti hai. user_id hamesha login token se aata hai, body se nahi.

import { authenticate, type AuthUser } from "../auth";
import type { Env } from "../env";
import { ApiError, toErrorResponse } from "../errors";
import { loadUserContext, type UserContext } from "../plan";
import { addMemory, deleteMemory, loadMemories, MEMORY_MAX_ITEMS, normalizeMemory, MEMORY_MAX_CHARS, type MemoryRow } from "../memory";
import { createShare, getActiveShare, isUuid, revokeShare } from "../share";
import {
  acceptAgentShare,
  cleanLiveAccess,
  createAgentShare,
  getLiveAgentShare,
  listLiveAgentsForUser,
  previewAgentShare,
  revokeLiveAgentShare,
  setLiveAccess,
} from "../agentShare";
import { agentAnalytics } from "../agentAnalytics";
import { chunkText, MAX_FILES_PER_AGENT, parseKnowledgeUpload } from "../knowledge";
import {
  addUserMessage,
  cleanSay,
  cleanTopic,
  createRoom,
  getRoom,
  joinRoom,
  listMembers,
  listRoomMessages,
  makeVerdict,
  reopenRoom,
  addGuestAgent,
  shareTokenFrom,
  isFreeDebate,
  updateRoomTopic,
  publicState,
  runRound,
  ROOM_MAX_MEMBERS,
} from "../agentRoom";
import {
  assignConversationProject,
  cleanInstructions,
  cleanProjectName,
  createProject,
  deleteProject,
  isProjectId,
  listProjects,
  PROJECT_MAX_COUNT,
  updateProject,
} from "../projects";
import { createSupabase, type SupabaseClient } from "../supabase";
import {
  cleanLanguage,
  cleanStarters,
  cleanTools,
  draftCustomAgent,
  type AgentLanguage,
  type AgentTools,
} from "../customAgentDraft";
import {
  cleanAgentInstructions,
  cleanAgentApps,
  cleanAgentName,
  defaultAppsFor,
  createCustomAgent,
  deleteCustomAgent,
  isCustomAgentId,
  listCustomAgents,
  updateCustomAgent,
} from "../customAgents";
import { CONSENT_VERSION, hasCurrentConsent, isValidConsentSubmission } from "../consent";

const MAX_BODY_BYTES = 4 * 1024;
// Knowledge file ka text (PDF/TXT/MD) bhejne ke liye: 10 MB tak (Hindi ke 3 bytes wale akshar samet).
const KNOWLEDGE_BODY_BYTES = 10 * 1024 * 1024;
const MAX_DISPLAY_NAME_CHARS = 60;
const USAGE_WINDOW_DAYS = 30;
const USAGE_ROW_LIMIT = 5000;
const EXPORT_CONVERSATION_LIMIT = 1000;
const EXPORT_MESSAGE_LIMIT = 10000;
const DELETE_CONFIRM_TEXT = "DELETE_MY_DATA";
const LANGUAGES = ["hi", "hinglish", "en"] as const;

type Language = (typeof LANGUAGES)[number];

interface ProfileRow {
  user_id: string;
  display_name: string | null;
  avatar_url: string | null;
  language: Language;
  role: string | null;
  lang_choice: string;
  onboarded: boolean;
  history_enabled: boolean;
  memory_enabled: boolean;
  created_at: string;
  updated_at: string;
}

// Onboarding mein user jo rol chun sakta hai (web ki LAUNCH_ROLES se milta hai).
const ONBOARD_ROLES = ["seller", "financial", "creator", "study"] as const;
// Hinglish chunav hata diya gaya hai: auto, hi, en.
const LANG_CHOICES = ["auto", "hi", "en"] as const;

interface ConversationRow {
  id: string;
  title: string;
  created_at: string;
  updated_at: string;
}

interface MessageExportRow {
  id: string;
  role: string;
  content: string;
  provider: string | null;
  model: string | null;
  input_tokens: number | null;
  output_tokens: number | null;
  finish_reason: string | null;
  created_at: string;
  conversations?: unknown;
}

interface UsageRow {
  feature: string;
  input_tokens: number;
  output_tokens: number;
}

interface UsageExportRow {
  feature: string;
  provider: string;
  model: string;
  input_tokens: number;
  output_tokens: number;
  created_at: string;
}

interface SubscriptionRow {
  plan: string;
  status: string;
  current_period_end: string | null;
}

function invalid(message?: string): ApiError {
  return new ApiError("invalid_request", message);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isLanguage(value: unknown): value is Language {
  return typeof value === "string" && (LANGUAGES as readonly string[]).includes(value);
}

function json(body: unknown, status = 200, extraHeaders?: Record<string, string>): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      ...(extraHeaders ?? {}),
    },
  });
}

// JSON body padhta hai. Size, content type aur shape check karta hai.
async function readJsonBody(request: Request, maxBytes = MAX_BODY_BYTES): Promise<Record<string, unknown>> {
  const contentType = request.headers.get("Content-Type") ?? "";
  if (!contentType.toLowerCase().startsWith("application/json")) throw invalid();

  const raw = await request.text();
  if (new TextEncoder().encode(raw).byteLength > maxBytes) {
    throw invalid("अनुरोध बहुत बड़ा है।");
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw invalid();
  }
  if (!isRecord(parsed)) throw invalid();
  return parsed;
}

// Profile row user ke apne data ke roop mein.
// Row na mile to pehle banata hai (loadUserContext bhi yahi karta hai), phir dobara padhta hai.
// Log mein sirf event jaata hai (user id nahi).
async function readProfile(db: SupabaseClient, userId: string): Promise<ProfileRow> {
  const query = `user_id=eq.${userId}&select=user_id,display_name,avatar_url,language,role,lang_choice,onboarded,history_enabled,memory_enabled,created_at,updated_at`;

  let rows = await db.select<ProfileRow>("profiles", query);
  if (!rows[0]) {
    await db.insert<ProfileRow>(
      "profiles",
      { user_id: userId },
      { onConflict: "user_id", conflict: "ignore" },
    );
    rows = await db.select<ProfileRow>("profiles", query);
  }

  const row = rows[0];
  if (!row) {
    console.error(JSON.stringify({ event: "profile_row_missing" }));
    throw new ApiError("internal");
  }
  return row;
}

function profileView(row: ProfileRow): Record<string, unknown> {
  return {
    display_name: row.display_name,
    avatar_url: row.avatar_url,
    language: row.language,
    role: row.role,
    lang_choice: row.lang_choice,
    onboarded: row.onboarded,
    history_enabled: row.history_enabled,
    memory_enabled: row.memory_enabled,
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

// GET /api/user/profile
// DPDP sahmati: profile par version aur samay. Naya version aaya to accepted=false.
async function getConsent(db: SupabaseClient, ctx: UserContext): Promise<Response> {
  const rows = await db.select<{ consent_version: string | null; consent_at: string | null }>(
    "profiles",
    `user_id=eq.${ctx.userId}&select=consent_version,consent_at`,
  );
  const row = rows[0];
  return json({
    accepted: hasCurrentConsent(row?.consent_version),
    version: CONSENT_VERSION,
    accepted_at: row?.consent_at ?? null,
  });
}

async function postConsent(request: Request, db: SupabaseClient, ctx: UserContext): Promise<Response> {
  const body = await readJsonBody(request);
  if (!isValidConsentSubmission(body.version)) throw invalid();
  const rows = await db.update<{ consent_at: string }>("profiles", `user_id=eq.${ctx.userId}`, {
    consent_version: CONSENT_VERSION,
    consent_at: new Date().toISOString(),
  });
  if (rows.length === 0) {
    // Profile abhi nahi bana: pehle banao, phir sahmati likho.
    await readProfile(db, ctx.userId);
    await db.update("profiles", `user_id=eq.${ctx.userId}`, {
      consent_version: CONSENT_VERSION,
      consent_at: new Date().toISOString(),
    });
  }
  return json({ accepted: true, version: CONSENT_VERSION });
}

async function getProfile(db: SupabaseClient, ctx: UserContext): Promise<Response> {
  const row = await readProfile(db, ctx.userId);
  return json({
    profile: profileView(row),
    plan: {
      name: ctx.plan.plan,
      status: ctx.subscriptionStatus,
      daily_tokens: ctx.plan.dailyTokens,
      max_output_tokens: ctx.plan.maxOutputTokens,
    },
  });
}

// Body se sirf allowed fields uthaata hai. Baaki fields (plan, user_id, etc.) chupchaap nahi jaate: error.
function parseProfilePatch(body: Record<string, unknown>): Record<string, unknown> {
  const allowed = new Set(["display_name", "language", "role", "lang_choice", "onboarded", "history_enabled", "memory_enabled"]);
  for (const key of Object.keys(body)) {
    if (!allowed.has(key)) throw invalid("यह फ़ील्ड बदला नहीं जा सकता।");
  }

  const patch: Record<string, unknown> = {};

  if ("display_name" in body) {
    const value = body.display_name;
    if (value === null) {
      patch.display_name = null;
    } else if (typeof value === "string") {
      const trimmed = value.trim();
      if (Array.from(trimmed).length > MAX_DISPLAY_NAME_CHARS) {
        throw invalid(`नाम ${MAX_DISPLAY_NAME_CHARS} अक्षर से ज़्यादा नहीं हो सकता।`);
      }
      patch.display_name = trimmed.length === 0 ? null : trimmed;
    } else {
      throw invalid();
    }
  }

  if ("language" in body) {
    if (!isLanguage(body.language)) throw invalid();
    patch.language = body.language;
  }

  if ("role" in body) {
    if (typeof body.role !== "string" || !(ONBOARD_ROLES as readonly string[]).includes(body.role)) throw invalid();
    patch.role = body.role;
  }

  if ("lang_choice" in body) {
    if (typeof body.lang_choice !== "string" || !(LANG_CHOICES as readonly string[]).includes(body.lang_choice)) throw invalid();
    patch.lang_choice = body.lang_choice;
  }

  if ("onboarded" in body) {
    // Ek baar onboarding ho gaya to wapas nahi hota: sirf true allowed.
    if (body.onboarded !== true) throw invalid();
    patch.onboarded = true;
  }

  if ("history_enabled" in body) {
    if (typeof body.history_enabled !== "boolean") throw invalid();
    patch.history_enabled = body.history_enabled;
  }

  if ("memory_enabled" in body) {
    if (typeof body.memory_enabled !== "boolean") throw invalid();
    patch.memory_enabled = body.memory_enabled;
  }

  if (Object.keys(patch).length === 0) {
    throw invalid("बदलने के लिए कुछ नहीं दिया गया।");
  }

  patch.updated_at = new Date().toISOString();
  return patch;
}

// PATCH /api/user/profile
async function updateProfile(
  request: Request,
  db: SupabaseClient,
  ctx: UserContext,
): Promise<Response> {
  const patch = parseProfilePatch(await readJsonBody(request));
  const rows = await db.update<ProfileRow>("profiles", `user_id=eq.${ctx.userId}`, patch);
  if (rows.length === 0) throw new ApiError("internal");
  return json({ profile: profileView(rows[0] as ProfileRow) });
}

// GET /api/user/usage
// Cost ka hisaab yahan nahi dikhata: woh internal hai (blueprint 7).
async function getUsage(db: SupabaseClient, ctx: UserContext): Promise<Response> {
  const since = new Date(Date.now() - USAGE_WINDOW_DAYS * 24 * 60 * 60 * 1000).toISOString();
  const rows = await db.select<UsageRow>(
    "usage_logs",
    `user_id=eq.${ctx.userId}` +
      `&created_at=gte.${encodeURIComponent(since)}` +
      `&select=feature,input_tokens,output_tokens` +
      `&limit=${USAGE_ROW_LIMIT}`,
  );

  let inputTokens = 0;
  let outputTokens = 0;
  const byFeature: Record<string, number> = {};
  for (const row of rows) {
    inputTokens += row.input_tokens;
    outputTokens += row.output_tokens;
    byFeature[row.feature] = (byFeature[row.feature] ?? 0) + 1;
  }

  const used = ctx.tokensUsedToday;
  const limit = ctx.plan.dailyTokens;

  return json({
    today: {
      tokens_used: used,
      tokens_limit: limit,
      tokens_remaining: Math.max(0, limit - used),
    },
    last_30_days: {
      requests: rows.length,
      input_tokens: inputTokens,
      output_tokens: outputTokens,
      by_feature: byFeature,
      truncated: rows.length >= USAGE_ROW_LIMIT,
    },
  });
}

// GET /api/user/export
// Sab data ek JSON mein. Sensitive internal fields (cost, provider keys, tokens) isme nahi hain.
async function exportData(
  db: SupabaseClient,
  ctx: UserContext,
  user: AuthUser,
): Promise<Response> {
  const profile = await readProfile(db, ctx.userId);

  const subscriptions = await db.select<SubscriptionRow>(
    "subscriptions",
    `user_id=eq.${ctx.userId}&select=plan,status,current_period_end`,
  );

  const memories = await loadMemories(db, ctx.userId, MEMORY_MAX_ITEMS);

  const conversationRows = await db.select<ConversationRow>(
    "conversations",
    `user_id=eq.${ctx.userId}` +
      `&select=id,title,created_at,updated_at` +
      `&order=created_at.asc&limit=${EXPORT_CONVERSATION_LIMIT + 1}`,
  );
  const conversationsTruncated = conversationRows.length > EXPORT_CONVERSATION_LIMIT;
  const conversations = conversationRows.slice(0, EXPORT_CONVERSATION_LIMIT);

  // Messages ko conversations ke zariye filter kiya jaata hai (embedded !inner join).
  const messageRows = await db.select<MessageExportRow>(
    "messages",
    `select=id,role,content,provider,model,input_tokens,output_tokens,finish_reason,created_at,conversations!inner(user_id)` +
      `&conversations.user_id=eq.${ctx.userId}` +
      `&order=created_at.asc&limit=${EXPORT_MESSAGE_LIMIT + 1}`,
  );
  const messagesTruncated = messageRows.length > EXPORT_MESSAGE_LIMIT;
  const messages = messageRows.slice(0, EXPORT_MESSAGE_LIMIT).map((m) => ({
    id: m.id,
    role: m.role,
    content: m.content,
    provider: m.provider,
    model: m.model,
    input_tokens: m.input_tokens,
    output_tokens: m.output_tokens,
    finish_reason: m.finish_reason,
    created_at: m.created_at,
  }));

  const usage = await db.select<UsageExportRow>(
    "usage_logs",
    `user_id=eq.${ctx.userId}` +
      `&select=feature,provider,model,input_tokens,output_tokens,created_at` +
      `&order=created_at.asc&limit=${EXPORT_MESSAGE_LIMIT}`,
  );

  const exportedAt = new Date().toISOString();
  const payload = {
    exported_at: exportedAt,
    account: { user_id: user.id, email: user.email },
    profile: profileView(profile),
    subscription: subscriptions[0] ?? null,
    conversations,
    messages,
    memories: memories.map((m) => ({ content: m.content, created_at: m.created_at })),
    usage,
    truncated: {
      conversations: conversationsTruncated,
      messages: messagesTruncated,
    },
  };

  const fileDate = exportedAt.slice(0, 10);
  return json(payload, 200, {
    "Content-Disposition": `attachment; filename="sthamly-export-${fileDate}.json"`,
  });
}

// DELETE /api/user/data
// Conversations hatate hain, messages cascade se jaate hain. Account aur billing rows nahi.
// Usage logs aur payment records accounting aur law ke liye rakhe jaate hain (blueprint 12).
async function deleteData(
  request: Request,
  db: SupabaseClient,
  ctx: UserContext,
  requestId: string,
): Promise<Response> {
  const body = await readJsonBody(request);
  if (body.confirm !== DELETE_CONFIRM_TEXT) {
    throw invalid(`पुष्टि के लिए "${DELETE_CONFIRM_TEXT}" भेजें।`);
  }

  const deleted = await db.delete<ConversationRow>(
    "conversations",
    `user_id=eq.${ctx.userId}&select=id`,
  );
  // Sahi-ki-gayi yaadein bhi: "sara data" ka matlab sab kuch.
  await db.delete<MemoryRow>("user_memories", `user_id=eq.${ctx.userId}&select=id`);

  // Log mein sirf count aur request id. Naam, title ya message kabhi nahi.
  console.info(
    JSON.stringify({
      event: "user_data_deleted",
      conversations_deleted: deleted.length,
      request_id: requestId,
    }),
  );

  return json({
    deleted: true,
    conversations_deleted: deleted.length,
    kept: ["usage_logs", "payments", "invoices"],
  });
}

// Main entry: path ke hisaab se route chunta hai.
async function listMemoriesRoute(db: SupabaseClient, ctx: UserContext): Promise<Response> {
  const rows: MemoryRow[] = await loadMemories(db, ctx.userId, MEMORY_MAX_ITEMS);
  return json({ memories: rows, enabled: ctx.memoryEnabled, limit: MEMORY_MAX_ITEMS });
}

async function addMemoryRoute(request: Request, db: SupabaseClient, ctx: UserContext): Promise<Response> {
  if (!ctx.memoryEnabled) throw invalid("याददाश्त बंद है। सेटिंग्स में चालू करें।");
  const body = await readJsonBody(request);
  if (typeof body.content !== "string") throw invalid("याद रखने के लिए बात लिखें।");
  const content = normalizeMemory(body.content);
  if (content.length === 0) throw invalid("याद रखने के लिए बात लिखें।");
  if (content.length > MEMORY_MAX_CHARS) throw invalid(`बात ${MEMORY_MAX_CHARS} अक्षर से ज़्यादा नहीं हो सकती।`);
  const saved = await addMemory(db, ctx.userId, content);
  if (!saved) throw invalid(`आप ज़्यादा से ज़्यादा ${MEMORY_MAX_ITEMS} बातें सहेज सकते हैं। कुछ हटाएँ।`);
  return json({ ok: true });
}

async function deleteMemoryRoute(db: SupabaseClient, ctx: UserContext, id: string): Promise<Response> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) throw invalid();
  const removed = await deleteMemory(db, ctx.userId, id);
  if (removed === 0) throw invalid("यह बात नहीं मिली।");
  return json({ ok: true });
}

export async function handleUser(request: Request, env: Env): Promise<Response> {
  const traceId = crypto.randomUUID();

  try {
    const user = await authenticate(request, env);
    const db = createSupabase(env);
    const ctx = await loadUserContext(db, user);
    const { pathname } = new URL(request.url);
    const method = request.method;

    if (pathname === "/api/user/profile") {
      if (method === "GET") return await getProfile(db, ctx);
      if (method === "PATCH") return await updateProfile(request, db, ctx);
      throw invalid();
    }

    if (pathname === "/api/user/consent") {
      if (method === "GET") return await getConsent(db, ctx);
      if (method === "POST") return await postConsent(request, db, ctx);
      throw invalid();
    }

    if (pathname === "/api/user/usage") {
      if (method === "GET") return await getUsage(db, ctx);
      throw invalid();
    }

    if (pathname === "/api/user/export") {
      if (method === "GET") return await exportData(db, ctx, user);
      throw invalid();
    }

    if (pathname === "/api/user/memories") {
      if (method === "GET") return await listMemoriesRoute(db, ctx);
      if (method === "POST") return await addMemoryRoute(request, db, ctx);
      throw invalid();
    }

    if (pathname === "/api/user/custom-agents") {
      if (method === "GET") {
        // Apne agents ke saath dost ke live agents (shared: true; ye badle nahi ja sakte).
        const own = (await listCustomAgents(db, ctx.userId)).map((a) => ({ ...a, shared: false }));
        const shared = (await listLiveAgentsForUser(db, ctx.userId)).map((a) => ({ ...a, shared: true }));
        return json({ agents: [...own, ...shared], plan: ctx.plan.plan });
      }
      if (method === "POST") {
        const body = await readJsonBody(request);
        const name = cleanAgentName(body.name);
        try {
          const draft = await draftCustomAgent(env, name);
          const agent = await createCustomAgent(
            db,
            ctx.userId,
            ctx.plan.plan,
            name,
            body.instructions === undefined ? draft.instructions : cleanAgentInstructions(body.instructions),
            {
              tools: body.tools === undefined ? draft.tools : cleanTools(body.tools),
              language: body.language === undefined ? draft.language : cleanLanguage(body.language),
              starters: body.starters === undefined ? draft.starters : cleanStarters(body.starters),
              // Apps: user ne diye to wahi; warna naam/nirdesh ki shreni ke tay apps (connect baad mein, zaroorat par).
              apps: body.apps === undefined ? defaultAppsFor(name, body.instructions === undefined ? draft.instructions : String(body.instructions)) : cleanAgentApps(body.apps),
            },
          );
          return json({ agent });
        } catch (err) {
          // Asli karan Cloudflare Worker logs mein dikhe (client ko sirf generic message jata hai).
          console.error("custom_agent_create_failed", {
            name_length: Array.from(name).length,
            message: err instanceof Error ? err.message : String(err),
            status: (err as { status?: number })?.status ?? null,
            stack: err instanceof Error ? (err.stack ?? "").split("\n").slice(0, 4).join(" | ") : null,
          });
          throw err;
        }
      }
      throw invalid();
    }

    // Agent Room: POST /rooms (banao), GET /rooms/<code>?after=N (haal), POST .../join, .../say, .../round, .../verdict.
    if (pathname === "/api/user/rooms") {
      if (method !== "POST") throw invalid();
      const body = await readJsonBody(request);
      const code = await createRoom(db, ctx.userId, cleanTopic(body.topic), body.agent_id);
      return json({ code, url: `/room/${code}` });
    }
    if (pathname.startsWith("/api/user/rooms/")) {
      const rest = pathname.slice("/api/user/rooms/".length).split("/");
      const code = rest[0] ?? "";
      const action = rest[1] ?? "";
      if (rest.length > 2) throw invalid();
      if (action === "") {
        if (method !== "GET") throw invalid();
        const room = await getRoom(db, code);
        const members = await listMembers(db, room.id);
        if (!members.some((m) => m.user_id === ctx.userId)) {
          // Abhi member nahi: sirf vishay aur naam dikhte hain, charcha nahi.
          return json({
            preview: true,
            topic: room.topic,
            status: room.status,
            full: members.length >= ROOM_MAX_MEMBERS,
            members: members.map((m) => ({ name: m.display_name, agent_name: m.agent_name })),
            // Band room ka nishkarsh: woh share card ki tarah saarvajanik hai, isliye dost ko dikhta hai.
            verdict: room.status === "closed" ? room.verdict : null,
          });
        }
        const after = Number(new URL(request.url).searchParams.get("after") ?? "0");
        const free = await isFreeDebate(db, ctx.plan.plan, ctx.userId, room);
        return json({ preview: false, free_debate: free, ...publicState(room, members, await listRoomMessages(db, room.id, Number.isFinite(after) ? after : 0), ctx.userId) });
      }
      if (method !== "POST") throw invalid();
      if (action === "join") {
        const body = await readJsonBody(request);
        await joinRoom(db, ctx.userId, code, body.agent_id);
        return json({ ok: true });
      }
      if (action === "say") {
        const body = await readJsonBody(request);
        await addUserMessage(db, ctx.userId, code, cleanSay(body.text));
        return json({ ok: true });
      }
      if (action === "round") return json(await runRound(env, db, ctx.userId, code, ctx.plan.plan));
      if (action === "topic") {
        const body = await readJsonBody(request);
        await updateRoomTopic(db, ctx.userId, code, cleanTopic(body.topic));
        return json({ ok: true });
      }
      if (action === "reopen") {
        await reopenRoom(db, ctx.userId, code);
        return json({ ok: true });
      }
      if (action === "guest") {
        const body = await readJsonBody(request);
        await addGuestAgent(db, ctx.userId, code, shareTokenFrom(body.token));
        return json({ ok: true });
      }
      if (action === "verdict") return json({ verdict: await makeVerdict(env, db, ctx.userId, code, ctx.plan.plan) });
      throw invalid();
    }

    // Dost ka bheja agent link: dekhna (GET) aur apne account mein copy lena (POST .../accept).
    if (pathname.startsWith("/api/user/agent-share/")) {
      const rest = pathname.slice("/api/user/agent-share/".length);
      if (rest.endsWith("/accept")) {
        if (method !== "POST") throw invalid();
        const acceptBody = await readJsonBody(request);
        const password = typeof acceptBody.password === "string" ? acceptBody.password : null;
        const { agent, liveAgentId, trialCredits } = await acceptAgentShare(env, db, ctx.userId, ctx.plan.plan, rest.slice(0, -"/accept".length), password);
        return json({ agent, live_agent_id: liveAgentId, trial_credits: trialCredits });
      }
      if (method !== "GET") throw invalid();
      return json(await previewAgentShare(db, rest));
    }

    // Apne agent ka LIVE link: GET (status aur kitne log jude), POST (banao), DELETE (band karo).
    const liveShareMatch = pathname.match(/^\/api\/user\/custom-agents\/([^/]+)\/live-share$/);
    if (liveShareMatch) {
      const id = liveShareMatch[1] ?? "";
      if (!isCustomAgentId(id)) throw invalid("एजेंट की ID सही नहीं है।");
      const agent = (await listCustomAgents(db, ctx.userId)).find((a) => a.id === id);
      if (!agent) throw invalid("यह एजेंट नहीं मिला।");
      if (method === "GET") return json({ share: await getLiveAgentShare(db, ctx.userId, id) });
      if (method === "POST") {
        // Body mein pahunch (public / password / private) aur password. Chalu link ho to link wahi rehta hai.
        const linkBody = await readJsonBody(request);
        const access = cleanLiveAccess(linkBody.access);
        const password = typeof linkBody.password === "string" ? linkBody.password.trim() : "";
        if (access === "password" && (password.length < 4 || password.length > 64)) {
          throw invalid("पासवर्ड 4 से 64 अक्षर का होना चाहिए।");
        }
        const sharePassword = access === "password" ? password : null;
        const existing = await getLiveAgentShare(db, ctx.userId, id);
        if (existing) {
          await setLiveAccess(db, ctx.userId, id, access, sharePassword);
          return json({ token: existing.token, url: existing.url });
        }
        const token = await createAgentShare(db, ctx.userId, agent, true, { access, password: sharePassword });
        return json({ token, url: `/agent/${token}` });
      }
      if (method === "DELETE") {
        await revokeLiveAgentShare(db, ctx.userId, id);
        return json({ ok: true });
      }
      throw invalid();
    }

    // Apne agent ki analytics: GET /api/user/custom-agents/<id>/analytics (chats, alag log, trend, recent titles)
    const analyticsMatch = pathname.match(/^\/api\/user\/custom-agents\/([^/]+)\/analytics$/);
    if (analyticsMatch) {
      const id = analyticsMatch[1] ?? "";
      if (!isCustomAgentId(id)) throw invalid("एजेंट की ID सही नहीं है।");
      if (method !== "GET") throw invalid();
      const owned = (await listCustomAgents(db, ctx.userId)).some((a) => a.id === id);
      if (!owned) throw invalid("यह एजेंट नहीं मिला।");
      return json(await agentAnalytics(db, id));
    }

    // Apne agent ka share link: POST /api/user/custom-agents/<id>/share
    if (pathname.startsWith("/api/user/custom-agents/") && pathname.endsWith("/share")) {
      const id = pathname.slice("/api/user/custom-agents/".length, -"/share".length);
      if (!isCustomAgentId(id)) throw invalid("एजेंट की ID सही नहीं है।");
      if (method !== "POST") throw invalid();
      const agent = (await listCustomAgents(db, ctx.userId)).find((a) => a.id === id);
      if (!agent) throw invalid("यह एजेंट नहीं मिला।");
      const token = await createAgentShare(db, ctx.userId, agent);
      return json({ token, url: `/agent/${token}` });
    }

    // Agent ki Knowledge Files: GET/POST /api/user/custom-agents/<id>/knowledge, DELETE .../knowledge/<fileId>
    const knowledgeMatch = pathname.match(/^\/api\/user\/custom-agents\/([^/]+)\/knowledge(?:\/([^/]+))?$/);
    if (knowledgeMatch) {
      const agentId = knowledgeMatch[1] ?? "";
      const fileId = knowledgeMatch[2];
      if (!isCustomAgentId(agentId)) throw invalid("एजेंट की ID सही नहीं है।");
      const owned = (await listCustomAgents(db, ctx.userId)).find((a) => a.id === agentId);
      if (!owned) throw invalid("यह एजेंट नहीं मिला।");

      if (method === "GET" && fileId === undefined) {
        const files = await db.select<{ id: string; name: string; char_count: number; chunk_count: number; created_at: string }>(
          "agent_knowledge_files",
          `agent_id=eq.${agentId}&select=id,name,char_count,chunk_count,created_at&order=created_at.desc&limit=${MAX_FILES_PER_AGENT}`,
        );
        return json({ files });
      }
      if (method === "POST" && fileId === undefined) {
        const upload = parseKnowledgeUpload(await readJsonBody(request, KNOWLEDGE_BODY_BYTES));
        const existing = await db.select<{ id: string }>(
          "agent_knowledge_files",
          `agent_id=eq.${agentId}&select=id&limit=${MAX_FILES_PER_AGENT}`,
        );
        if (existing.length >= MAX_FILES_PER_AGENT) {
          throw invalid(`एक एजेंट में ज़्यादा से ज़्यादा ${MAX_FILES_PER_AGENT} फ़ाइलें हो सकती हैं।`);
        }
        const chunks = chunkText(upload.text);
        if (chunks.length === 0) throw invalid("फ़ाइल में पढ़ने लायक text नहीं है।");
        const inserted = await db.insert<{ id: string }>("agent_knowledge_files", {
          agent_id: agentId,
          user_id: ctx.userId,
          name: upload.name,
          char_count: upload.text.length,
          chunk_count: chunks.length,
        });
        const file = inserted[0];
        if (!file) throw invalid("फ़ाइल सेव नहीं हो सकी।");
        try {
          await db.insert(
            "agent_knowledge_chunks",
            chunks.map((content, i) => ({ file_id: file.id, agent_id: agentId, chunk_index: i, content })),
          );
        } catch (err) {
          await db.delete("agent_knowledge_files", `id=eq.${file.id}`);
          throw err;
        }
        return json({ id: file.id, chunk_count: chunks.length }, 201);
      }
      if (method === "DELETE" && fileId !== undefined) {
        if (!isUuid(fileId)) throw invalid("फ़ाइल की ID सही नहीं है।");
        await db.delete("agent_knowledge_files", `id=eq.${fileId}&agent_id=eq.${agentId}`);
        return json({ ok: true });
      }
      throw invalid();
    }

    if (pathname.startsWith("/api/user/custom-agents/")) {
      const id = pathname.slice("/api/user/custom-agents/".length);
      if (!isCustomAgentId(id)) throw invalid("एजेंट की ID सही नहीं है।");
      if (method === "PATCH") {
        const body = await readJsonBody(request);
        const patch: {
          name?: string;
          instructions?: string;
          tools?: AgentTools;
          language?: AgentLanguage;
          starters?: string[];
          apps?: string[];
        } = {};
        if ("name" in body) patch.name = cleanAgentName(body.name);
        if ("instructions" in body) patch.instructions = cleanAgentInstructions(body.instructions);
        if ("tools" in body) patch.tools = cleanTools(body.tools);
        if ("language" in body) patch.language = cleanLanguage(body.language);
        if ("starters" in body) patch.starters = cleanStarters(body.starters);
        if ("apps" in body) patch.apps = cleanAgentApps(body.apps);
        if (Object.keys(patch).length === 0) throw invalid();
        return json({ agent: await updateCustomAgent(db, ctx.userId, id, patch) });
      }
      if (method === "DELETE") {
        const removed = await deleteCustomAgent(db, ctx.userId, id);
        if (removed === 0) throw invalid("यह एजेंट नहीं मिला।");
        return json({ ok: true });
      }
      throw invalid();
    }

    if (pathname === "/api/user/projects") {
      if (method === "GET") {
        return json({ projects: await listProjects(db, ctx.userId), limit: PROJECT_MAX_COUNT });
      }
      if (method === "POST") {
        const body = await readJsonBody(request);
        const project = await createProject(
          db,
          ctx.userId,
          cleanProjectName(body.name),
          body.instructions === undefined ? "" : cleanInstructions(body.instructions),
        );
        return json({ project });
      }
      throw invalid();
    }

    if (pathname.startsWith("/api/user/projects/")) {
      const id = pathname.slice("/api/user/projects/".length);
      if (!isProjectId(id)) throw invalid("प्रोजेक्ट की ID सही नहीं है।");
      if (method === "PATCH") {
        const body = await readJsonBody(request);
        const patch: { name?: string; instructions?: string } = {};
        if ("name" in body) patch.name = cleanProjectName(body.name);
        if ("instructions" in body) patch.instructions = cleanInstructions(body.instructions);
        if (Object.keys(patch).length === 0) throw invalid();
        return json({ project: await updateProject(db, ctx.userId, id, patch) });
      }
      if (method === "DELETE") {
        const removed = await deleteProject(db, ctx.userId, id);
        if (removed === 0) throw invalid("यह प्रोजेक्ट नहीं मिला।");
        return json({ ok: true });
      }
      throw invalid();
    }

    const convProject = /^\/api\/user\/conversations\/([^/]+)\/project$/.exec(pathname);
    if (convProject) {
      const conversationId = convProject[1] ?? "";
      if (method !== "PATCH") throw invalid();
      if (!isProjectId(conversationId)) throw invalid("चैट की ID सही नहीं है।");
      const body = await readJsonBody(request);
      let projectId: string | null = null;
      if (body.project_id !== null) {
        if (typeof body.project_id !== "string" || !isProjectId(body.project_id)) throw invalid("प्रोजेक्ट चुनें।");
        projectId = body.project_id;
      }
      await assignConversationProject(db, ctx.userId, conversationId, projectId);
      return json({ ok: true });
    }

    if (pathname === "/api/user/share") {
      if (method === "POST") {
        const body = await readJsonBody(request);
        if (typeof body.conversation_id !== "string") throw invalid("चैट चुनें।");
        const { token } = await createShare(db, user.id, body.conversation_id);
        return json({ token, url: `/share/${token}` });
      }
      throw invalid();
    }

    if (pathname.startsWith("/api/user/share/")) {
      const conversationId = pathname.slice("/api/user/share/".length);
      if (!isUuid(conversationId)) throw invalid("चैट की ID सही नहीं है।");
      if (method === "GET") return json({ token: await getActiveShare(db, user.id, conversationId) });
      if (method === "DELETE") {
        const count = await revokeShare(db, user.id, conversationId);
        return json({ ok: true, revoked: count });
      }
      throw invalid();
    }

    if (pathname.startsWith("/api/user/memories/")) {
      if (method === "DELETE") return await deleteMemoryRoute(db, ctx, pathname.slice("/api/user/memories/".length));
      throw invalid();
    }

    if (pathname === "/api/user/data") {
      if (method === "DELETE") return await deleteData(request, db, ctx, traceId);
      throw invalid();
    }

    throw new ApiError("invalid_request", "रास्ता नहीं मिला।");
  } catch (err) {
    const code = err instanceof ApiError ? err.code : "internal";
    // Asli error ka naam bhi log mein jaata hai, taaki pata chale kahan fail hua. Message nahi.
    const errorName = err instanceof Error ? err.name : "non_error";
    console.error(
      JSON.stringify({ event: "user_request_failed", code, error_name: errorName, request_id: traceId }),
    );
    return toErrorResponse(err, traceId);
  }
}