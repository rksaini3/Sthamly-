import { API_BASE } from "../lib/apiBase";
import { isOfflineError, loadOffline, saveOffline } from "../lib/offlineCache";
// Sthamly AI web: Worker API client (Blueprint 3.0, section 6 aur 10, guest mode)
// Login hai to token jaata hai (Authorization). Nahi hai to guest ID jaati hai (X-Guest-Id).
// Guest ID browser mein ek baar banti hai aur save rehti hai. Ye secret nahi, bas pehchan hai.
// Chat streaming SSE se padhi jaati hai: delta, done, error. Baaki sab simple JSON.
// Worker ke error codes fixed hain. Unknown code 'internal' ban jaata hai.
// Raw server ya provider text kabhi console ya UI mein nahi, sirf code aur request id.


const GUEST_ID_KEY = "sthamly_guest_id";
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const ERROR_CODES = [
  "unauthenticated",
  "rate_limited",
  "budget_exceeded",
  "credits_exhausted",
  "plan_required",
  "provider_unavailable",
  "tool_denied",
  "invalid_request",
  "internal",
] as const;

export type ErrorCode = (typeof ERROR_CODES)[number];

const FALLBACK_MESSAGE: Record<ErrorCode, string> = {
  unauthenticated: "पहले लॉग-इन करें।",
  rate_limited: "थोड़ी देर बाद कोशिश करें।",
  budget_exceeded: "आज की सीमा पूरी हो गई। कल फिर कोशिश करें या टॉप-अप करें।",
  credits_exhausted: "आपके क्रेडिट खत्म हो गए हैं। प्लान बदलें या बूस्टर लें।",
  plan_required: "यह सुविधा आपके प्लान में नहीं है।",
  provider_unavailable: "अभी सेवा उपलब्ध नहीं है। थोड़ी देर बाद कोशिश करें।",
  tool_denied: "यह कार्रवाई अनुमति नहीं है।",
  invalid_request: "अनुरोध सही नहीं है।",
  internal: "कुछ गड़बड़ हो गई। कृपया दोबारा कोशिश करें।",
};

// Network ही नहीं पहुंचा (इंटरनेट, API का पता, CORS): असली वजह छिपाने के बजाय साफ़ बताएं।
export const NETWORK_MESSAGE = "सर्वर से संपर्क नहीं हो पाया। इंटरनेट जांचें या थोड़ी देर बाद दोबारा कोशिश करें।";

export class ApiClientError extends Error {
  readonly code: ErrorCode;
  readonly retryable: boolean;
  readonly requestId: string | null;

  constructor(code: ErrorCode, message: string, retryable: boolean, requestId: string | null) {
    super(message);
    this.name = "ApiClientError";
    this.code = code;
    this.retryable = retryable;
    this.requestId = requestId;
  }
}

// ---------------------------------------------------------------
// Guest ID
// ---------------------------------------------------------------

// Memory mein fallback, agar localStorage band ho (private mode ya kuch WebView).
let memoryGuestId: string | null = null;

// Guest ID lautata hai. Pehli baar ho to banati hai aur save karti hai.
export function getGuestId(): string {
  try {
    const saved = window.localStorage.getItem(GUEST_ID_KEY);
    if (saved !== null && UUID_RE.test(saved)) return saved;

    const fresh = crypto.randomUUID();
    window.localStorage.setItem(GUEST_ID_KEY, fresh);
    return fresh;
  } catch {
    // Storage nahi chal rahi: ek hi session ke liye memory mein rakhte hain.
    if (memoryGuestId === null) memoryGuestId = crypto.randomUUID();
    return memoryGuestId;
  }
}

// Ye error guest ke limit ya login maangne ka signal hai (Worker: unauthenticated).
export function isLoginRequired(err: unknown): boolean {
  return err instanceof ApiClientError && err.code === "unauthenticated";
}

// ---------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------

function toErrorCode(value: unknown): ErrorCode {
  return typeof value === "string" && (ERROR_CODES as readonly string[]).includes(value)
    ? (value as ErrorCode)
    : "internal";
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isAbort(err: unknown): boolean {
  return err instanceof DOMException && err.name === "AbortError";
}

// Worker ka error body padhta hai: { error: { code, message, retryable, request_id } }.
// Body galat ho to 'internal'.
async function errorFromResponse(res: Response): Promise<ApiClientError> {
  let body: unknown = null;
  try {
    body = await res.json();
  } catch {
    body = null;
  }

  const inner = isRecord(body) && isRecord(body.error) ? body.error : null;
  const code = toErrorCode(inner?.code);
  // संरचित जवाब न हो (जैसे Vercel या proxy का HTML 404/502): असली status भी दिखाएं
  const message =
    inner && typeof inner.message === "string" && inner.message.length > 0
      ? inner.message
      : `${FALLBACK_MESSAGE[code]} (त्रुटि ${res.status})`;
  const retryable = inner && typeof inner.retryable === "boolean" ? inner.retryable : false;
  const requestId = inner && typeof inner.request_id === "string" ? inner.request_id : null;

  return new ApiClientError(code, message, retryable, requestId);
}

// Login wali requests ke liye token zaroori hai.
function authHeaders(token: string): Record<string, string> {
  return { Authorization: `Bearer ${token}` };
}

// Ek JSON request. Non-2xx par ApiClientError.
export async function requestJson<T>(
  path: string,
  opts: {
    token: string;
    method: "GET" | "POST" | "PATCH" | "DELETE";
    body?: unknown;
    signal?: AbortSignal;
  },
): Promise<T> {
  const headers: Record<string, string> = { ...authHeaders(opts.token), Accept: "application/json" };
  if (opts.body !== undefined) headers["Content-Type"] = "application/json";

  let res: Response;
  try {
    res = await fetch(`${API_BASE}${path}`, {
      method: opts.method,
      headers,
      body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
      signal: opts.signal,
    });
  } catch (err) {
    if (isAbort(err)) throw err;
    throw new ApiClientError("internal", NETWORK_MESSAGE, true, null);
  }

  if (!res.ok) throw await errorFromResponse(res);
  return (await res.json()) as T;
}

// ---------------------------------------------------------------
// Types (Worker ke response shapes se match karte hain)
// ---------------------------------------------------------------

export interface ConversationSummary {
  id: string;
  title: string;
  created_at: string;
  updated_at: string;
  project_id?: string | null;
}

export interface StoredMessage {
  id: string;
  role: "user" | "assistant" | "system";
  content: string;
  provider: string | null;
  model: string | null;
  finish_reason: string | null;
  created_at: string;
}

export interface ChatTurn {
  role: "user" | "assistant";
  content: string;
}

export interface ChatDoneMeta {
  request_id: string;
  provider: string;
  model: string;
  input_tokens: number;
  output_tokens: number;
  finish_reason: "stop" | "length" | "tool_calls" | "error";
}

export interface ProfileView {
  display_name: string | null;
  avatar_url: string | null;
  language: "hi" | "en";
  role: string | null;
  lang_choice: "auto" | "hi" | "en";
  onboarded: boolean;
  history_enabled: boolean;
  memory_enabled: boolean;
  created_at: string;
  updated_at: string;
}

export interface ProfileResponse {
  profile: ProfileView;
  plan: {
    name: string;
    status: "active" | "past_due" | "cancelled";
    daily_tokens: number;
    max_output_tokens: number;
  };
}

export interface UsageResponse {
  today: { tokens_used: number; tokens_limit: number; tokens_remaining: number };
  last_30_days: {
    requests: number;
    input_tokens: number;
    output_tokens: number;
    by_feature: Record<string, number>;
    truncated: boolean;
  };
}

// ---------------------------------------------------------------
// Chat streaming (guest ya login dono)
// ---------------------------------------------------------------

export interface StreamChatInput {
  message: string;
  // Guest ke liye hamesha null (guest ki chat server par save nahi hoti).
  conversationId: string | null;
  // History: guest ke liye zaroori (server yaad nahi rakhta). Login user ke liye sirf history off hone par.
  history?: ChatTurn[];
  // Har send ke liye naya key: retry ka double usage nahi banta.
  idempotencyKey: string;
  // Form submit ka sandesh: server planner (document/kaam) skip kare.
  skipPlan?: boolean;
  // Role mode. Na ho to server 'general' maanta hai.
  mode?: "general" | "shop" | "study" | "legal" | "creator" | "farmer" | "govt" | "tutor";
  // Bhasha: auto ya chuni hui. Server is hisaab se jawab deta hai.
  language?: "hi" | "hinglish" | "en";
  // Custom agent ki ID: uske nirdesh aur uske chune apps hi is sandesh par lagen.
  agentId?: string | null;
}

export interface LiveSource {
  title: string;
  url: string;
}

export interface LiveInfo {
  found: boolean;
  sources: LiveSource[];
}

// Gmail jaise kaam: email bhejne se pehle user ki pushti chahiye.
export interface ConfirmRequest {
  action_id: string;
  tool: string;
  connector: string;
  arguments: Record<string, unknown>;
  // Pehli line kaam ka naam, baaki lines padhne layak vivaran (raw JSON nahi).
  summary?: string[];
  // Card ki bhasha: user ke message ki script se (Hindi ya English).
  lang?: "hi" | "en";
}

export interface StreamChatHandlers {
  // Jawab banne se pehle ki stage: "thinking" ya "searching" (taaza jaankari khoj raha hai).
  onStatus?: (stage: "thinking" | "searching") => void;
  onDelta: (text: string) => void;
  onDone: (meta: ChatDoneMeta) => void;
  // Live search ka nateeja (jawab shuru hone se pehle aata hai).
  onLive?: (info: LiveInfo) => void;
  onConfirm?: (req: ConfirmRequest) => void;
}

// SSE block ek event hota hai: "event: <name>" aur "data: <json>" lines, phir khaali line.
// Lines ":" se shuru ho to comment (keep-alive) hai, use chhod dete hain.
function parseSseBlock(block: string): { name: string; data: string } | null {
  let name = "message";
  const dataLines: string[] = [];
  for (const rawLine of block.split("\n")) {
    if (rawLine.length === 0 || rawLine.startsWith(":")) continue;
    if (rawLine.startsWith("event:")) {
      name = rawLine.slice(6).trim();
    } else if (rawLine.startsWith("data:")) {
      dataLines.push(rawLine.slice(5).replace(/^ /, ""));
    }
  }
  if (dataLines.length === 0) return null;
  return { name, data: dataLines.join("\n") };
}

// Stream ko chunks mein padhta hai. Adhoore block agle chunk tak rukte hain.
async function consumeSse(
  body: ReadableStream<Uint8Array>,
  onEvent: (name: string, data: string) => void,
): Promise<void> {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });

      let boundary: number;
      while ((boundary = buffer.indexOf("\n\n")) !== -1) {
        const block = buffer.slice(0, boundary);
        buffer = buffer.slice(boundary + 2);
        const parsed = parseSseBlock(block);
        if (parsed) onEvent(parsed.name, parsed.data);
      }
    }

    buffer += decoder.decode();
    const tail = parseSseBlock(buffer);
    if (tail) onEvent(tail.name, tail.data);
  } finally {
    reader.releaseLock();
  }
}

function parseJsonSafe(data: string): unknown {
  try {
    return JSON.parse(data);
  } catch {
    return null;
  }
}

// Chat bhejta hai aur reply stream karta hai. Token ho to login user, nahi to guest.
// Abort (user ne roka) par AbortError throw hota hai, caller use chhod sakta hai.
export async function streamChat(
  token: string | null,
  input: StreamChatInput,
  handlers: StreamChatHandlers,
  signal?: AbortSignal,
): Promise<{ conversationId: string | null }> {
  const payload: Record<string, unknown> = {
    message: input.message,
    conversation_id: input.conversationId,
  };
  if (input.history) payload.history = input.history;
  if (input.mode) payload.mode = input.mode;
  if (input.language) payload.language = input.language;
  // Form ka jawab: server planner skip kare.
  if (input.skipPlan) payload.skip_plan = true;
  if (input.agentId) payload.agent_id = input.agentId;

  // Login hai to token, nahi to guest ID. Dono ek saath nahi jaate.
  const identity: Record<string, string> =
    token !== null ? authHeaders(token) : { "X-Guest-Id": getGuestId() };

  let res: Response;
  try {
    res = await fetch(`${API_BASE}/api/ai/chat`, {
      method: "POST",
      headers: {
        ...identity,
        "Content-Type": "application/json",
        Accept: "text/event-stream",
        "Idempotency-Key": input.idempotencyKey,
      },
      body: JSON.stringify(payload),
      signal,
    });
  } catch (err) {
    if (isAbort(err)) throw err;
    throw new ApiClientError("internal", NETWORK_MESSAGE, true, null);
  }

  // Galat connection par JSON error aata hai (stream nahi), isliye yahin rok lete hain.
  if (!res.ok) throw await errorFromResponse(res);
  if (!res.body) {
    throw new ApiClientError("internal", FALLBACK_MESSAGE.internal, true, null);
  }

  const conversationId = res.headers.get("X-Conversation-Id");

  // State object mein: callback ke andar badalne par TypeScript ka narrowing galat nahi hota.
  const state: { finished: boolean; error: ApiClientError | null } = {
    finished: false,
    error: null,
  };

  await consumeSse(res.body, (name, data) => {
    if (state.error !== null) return;
    const parsed = parseJsonSafe(data);
    const obj = isRecord(parsed) ? parsed : {};

    if (name === "status") {
      if (obj.stage === "thinking" || obj.stage === "searching") handlers.onStatus?.(obj.stage);
      return;
    }
    if (name === "delta") {
      if (typeof obj.text === "string") handlers.onDelta(obj.text);
      return;
    }
    if (name === "live") {
      const sources: LiveSource[] = Array.isArray(obj.sources)
        ? obj.sources.flatMap((s): LiveSource[] => {
            if (!isRecord(s) || typeof s.title !== "string" || typeof s.url !== "string") return [];
            return [{ title: s.title, url: s.url }];
          })
        : [];
      handlers.onLive?.({ found: obj.found === true, sources });
      return;
    }
    if (name === "confirm_required") {
      if (
        typeof obj.action_id === "string" &&
        typeof obj.tool === "string" &&
        typeof obj.connector === "string" &&
        isRecord(obj.arguments)
      ) {
        handlers.onConfirm?.({
          action_id: obj.action_id,
          tool: obj.tool,
          connector: obj.connector,
          arguments: obj.arguments,
          summary: Array.isArray(obj.summary) ? obj.summary.filter((x): x is string => typeof x === "string") : undefined,
          lang: obj.lang === "en" ? "en" : obj.lang === "hi" ? "hi" : undefined,
        });
      }
      return;
    }
    if (name === "done") {
      state.finished = true;
      handlers.onDone(obj as unknown as ChatDoneMeta);
      return;
    }
    if (name === "error") {
      const code = toErrorCode(obj.code);
      const message =
        typeof obj.message === "string" && obj.message.length > 0
          ? obj.message
          : FALLBACK_MESSAGE[code];
      state.error = new ApiClientError(
        code,
        message,
        obj.retryable === true,
        typeof obj.request_id === "string" ? obj.request_id : null,
      );
    }
    // tool_call aur confirm_required abhi nahi chalte (Phase 3 mein aayenge).
  });

  if (state.error !== null) throw state.error;
  if (!state.finished) {
    throw new ApiClientError("internal", "जवाब अधूरा रह गया। दोबारा कोशिश करें।", true, null);
  }

  return { conversationId };
}

// ---------------------------------------------------------------
// Profile, usage aur history (sirf login user ke liye)
// ---------------------------------------------------------------

export function getProfile(token: string, signal?: AbortSignal): Promise<ProfileResponse> {
  return requestJson<ProfileResponse>("/api/user/profile", { token, method: "GET", signal });
}

export interface MemoryItem {
  id: string;
  content: string;
  created_at: string;
}

export function listMemories(token: string): Promise<{ memories: MemoryItem[]; enabled: boolean; limit: number }> {
  return requestJson("/api/user/memories", { token, method: "GET" });
}

export function addMemory(token: string, content: string): Promise<{ ok: boolean }> {
  return requestJson("/api/user/memories", { token, method: "POST", body: { content } });
}

export function deleteMemory(token: string, id: string): Promise<{ ok: boolean }> {
  return requestJson(`/api/user/memories/${encodeURIComponent(id)}`, { token, method: "DELETE" });
}

export interface SharedChat {
  title: string;
  created_at: string;
  messages: { role: "user" | "assistant"; content: string }[];
  truncated: boolean;
}

export function createShare(token: string, conversationId: string): Promise<{ token: string; url: string }> {
  return requestJson("/api/user/share", { token, method: "POST", body: { conversation_id: conversationId } });
}

export function getShareToken(token: string, conversationId: string): Promise<{ token: string | null }> {
  return requestJson(`/api/user/share/${encodeURIComponent(conversationId)}`, { token, method: "GET" });
}

export function revokeShare(token: string, conversationId: string): Promise<{ ok: boolean; revoked: number }> {
  return requestJson(`/api/user/share/${encodeURIComponent(conversationId)}`, { token, method: "DELETE" });
}

// Public: login nahi chahiye. Band ya galat link par saaf sandesh.
export async function readSharedChat(shareToken: string): Promise<SharedChat> {
  let res: Response;
  try {
    res = await fetch(`${API_BASE}/api/share/${encodeURIComponent(shareToken)}`, {
      headers: { Accept: "application/json" },
    });
  } catch {
    throw new Error("नेटवर्क की दिक्कत है। फिर कोशिश करें।");
  }
  if (!res.ok) throw new Error("यह लिंक बंद है या मौजूद नहीं।");
  return (await res.json()) as SharedChat;
}

export interface ProjectItem {
  id: string;
  name: string;
  instructions: string;
  created_at: string;
  updated_at: string;
}

export function listProjects(token: string): Promise<{ projects: ProjectItem[]; limit: number }> {
  return requestJson("/api/user/projects", { token, method: "GET" });
}

export function createProjectApi(token: string, name: string, instructions: string): Promise<{ project: ProjectItem }> {
  return requestJson("/api/user/projects", { token, method: "POST", body: { name, instructions } });
}

export function updateProjectApi(
  token: string,
  id: string,
  patch: { name?: string; instructions?: string },
): Promise<{ project: ProjectItem }> {
  return requestJson(`/api/user/projects/${encodeURIComponent(id)}`, { token, method: "PATCH", body: patch });
}

export function deleteProjectApi(token: string, id: string): Promise<{ ok: boolean }> {
  return requestJson(`/api/user/projects/${encodeURIComponent(id)}`, { token, method: "DELETE" });
}

export interface AgentTools {
  web_search: boolean;
  citations: boolean;
  style_check: boolean;
  code_format: boolean;
}

export interface CustomAgentItem {
  id: string;
  name: string;
  instructions: string;
  tools: AgentTools;
  language: "hi" | "hinglish" | "en";
  starters: string[];
  // Connected apps (toolkit slugs) jo is agent ko chalane hain. Khaali = koi app nahi.
  apps: string[];
  created_at: string;
  updated_at: string;
  // Dost ka live-shared agent (owner ka hai, ye badla nahi ja sakta). Apni list mein false.
  shared?: boolean;
}

export interface LiveShareInfo {
  token: string;
  url: string;
  expires_at: string;
  member_count: number;
}

export function getLiveShareApi(token: string, id: string): Promise<{ share: LiveShareInfo | null }> {
  return requestJson(`/api/user/custom-agents/${encodeURIComponent(id)}/live-share`, { token, method: "GET" });
}

export function createLiveShareApi(token: string, id: string): Promise<{ token: string; url: string }> {
  return requestJson(`/api/user/custom-agents/${encodeURIComponent(id)}/live-share`, { token, method: "POST" });
}

export function revokeLiveShareApi(token: string, id: string): Promise<{ ok: boolean }> {
  return requestJson(`/api/user/custom-agents/${encodeURIComponent(id)}/live-share`, { token, method: "DELETE" });
}

export function listCustomAgents(token: string): Promise<{ agents: CustomAgentItem[]; plan: string }> {
  return requestJson("/api/user/custom-agents", { token, method: "GET" });
}

// Sirf naam bhejein: instructions, tools, bhasha aur starter prompts server apne-aap bharta hai.
export function createCustomAgentApi(token: string, name: string): Promise<{ agent: CustomAgentItem }> {
  return requestJson("/api/user/custom-agents", { token, method: "POST", body: { name } });
}

export function updateCustomAgentApi(
  token: string,
  id: string,
  patch: Partial<Pick<CustomAgentItem, "instructions" | "tools" | "language" | "starters" | "name" | "apps">>,
): Promise<{ agent: CustomAgentItem }> {
  return requestJson(`/api/user/custom-agents/${encodeURIComponent(id)}`, { token, method: "PATCH", body: patch });
}

export function deleteCustomAgentApi(token: string, id: string): Promise<{ ok: boolean }> {
  return requestJson(`/api/user/custom-agents/${encodeURIComponent(id)}`, { token, method: "DELETE" });
}

// Agent ka share link: server snapshot banata hai (apps nahi jaate). Link /agent/<token> hota hai.
export function shareCustomAgentApi(token: string, id: string): Promise<{ token: string; url: string }> {
  return requestJson(`/api/user/custom-agents/${encodeURIComponent(id)}/share`, { token, method: "POST" });
}

export function previewSharedAgentApi(
  token: string,
  shareToken: string,
): Promise<{ name: string; starters: string[]; language: "hi" | "hinglish" | "en" }> {
  return requestJson(`/api/user/agent-share/${encodeURIComponent(shareToken)}`, { token, method: "GET" });
}

export function acceptSharedAgentApi(
  token: string,
  shareToken: string,
): Promise<{ agent: CustomAgentItem | null; live_agent_id: string | null; trial_credits: number }> {
  return requestJson(`/api/user/agent-share/${encodeURIComponent(shareToken)}/accept`, { token, method: "POST" });
}

// ---- Agent Room ----
export interface RoomMember { id: string; name: string; agent_name: string; is_me: boolean; guest?: boolean }
export interface RoomMessage { seq: number; role: "user" | "agent"; speaker: string; content: string; mine: boolean }
export interface RoomState {
  preview: false;
  // Is viewer ki baari/nishkarsh muft hai (free plan, apna muft room).
  free_debate?: boolean;
  room: { code: string; topic: string; status: "open" | "closed"; rounds_done: number; verdict: string | null; is_owner: boolean };
  members: RoomMember[];
  messages: RoomMessage[];
  limits: { max_members: number; max_agent_messages: number; auto_messages: number; turn_credits: number; verdict_credits: number };
}
export interface RoomPreview {
  preview: true;
  topic: string;
  status: "open" | "closed";
  full: boolean;
  members: { name: string; agent_name: string }[];
  verdict?: string | null;
}

export function createRoomApi(token: string, topic: string, agentId: string | null): Promise<{ code: string; url: string }> {
  return requestJson("/api/user/rooms", { token, method: "POST", body: { topic, agent_id: agentId } });
}

export function getRoomApi(token: string, code: string, after: number): Promise<RoomState | RoomPreview> {
  return requestJson(`/api/user/rooms/${encodeURIComponent(code)}?after=${after}`, { token, method: "GET" });
}

export function joinRoomApi(token: string, code: string, agentId: string | null): Promise<{ ok: boolean }> {
  return requestJson(`/api/user/rooms/${encodeURIComponent(code)}/join`, { token, method: "POST", body: { agent_id: agentId } });
}

export function sayRoomApi(token: string, code: string, text: string): Promise<{ ok: boolean }> {
  return requestJson(`/api/user/rooms/${encodeURIComponent(code)}/say`, { token, method: "POST", body: { text } });
}

export function roundRoomApi(
  token: string,
  code: string,
): Promise<{ spoke: number; stopped: "credits" | "limit" | "error" | null; agreed: boolean; agent_total: number }> {
  return requestJson(`/api/user/rooms/${encodeURIComponent(code)}/round`, { token, method: "POST", body: {} });
}

export function addGuestAgentApi(token: string, code: string, shareLink: string): Promise<{ ok: boolean }> {
  return requestJson(`/api/user/rooms/${encodeURIComponent(code)}/guest`, { token, method: "POST", body: { token: shareLink } });
}

export function updateRoomTopicApi(token: string, code: string, topic: string): Promise<{ ok: boolean }> {
  return requestJson(`/api/user/rooms/${encodeURIComponent(code)}/topic`, { token, method: "POST", body: { topic } });
}

export function reopenRoomApi(token: string, code: string): Promise<{ ok: boolean }> {
  return requestJson(`/api/user/rooms/${encodeURIComponent(code)}/reopen`, { token, method: "POST", body: {} });
}

export function verdictRoomApi(token: string, code: string): Promise<{ verdict: string }> {
  return requestJson(`/api/user/rooms/${encodeURIComponent(code)}/verdict`, { token, method: "POST", body: {} });
}

export function setConversationProject(token: string, conversationId: string, projectId: string | null): Promise<{ ok: boolean }> {
  return requestJson(`/api/user/conversations/${encodeURIComponent(conversationId)}/project`, {
    token,
    method: "PATCH",
    body: { project_id: projectId },
  });
}

export function updateProfile(
  token: string,
  patch: Partial<Pick<ProfileView, "display_name" | "language" | "role" | "lang_choice" | "onboarded" | "history_enabled" | "memory_enabled">>,
): Promise<{ profile: ProfileView }> {
  return requestJson<{ profile: ProfileView }>("/api/user/profile", {
    token,
    method: "PATCH",
    body: patch,
  });
}

export function getUsage(token: string, signal?: AbortSignal): Promise<UsageResponse> {
  return requestJson<UsageResponse>("/api/user/usage", { token, method: "GET", signal });
}

export function listConversations(
  token: string,
  opts: { limit?: number; before?: string } = {},
  signal?: AbortSignal,
): Promise<{ conversations: ConversationSummary[]; next_cursor: string | null }> {
  const params = new URLSearchParams();
  if (opts.limit !== undefined) params.set("limit", String(opts.limit));
  if (opts.before !== undefined) params.set("before", opts.before);
  const query = params.toString();
  const cacheKey = opts.before === undefined ? "conversations" : null;
  return requestJson<{ conversations: ConversationSummary[]; next_cursor: string | null }>(
    `/api/chat/history${query ? `?${query}` : ""}`,
    { token, method: "GET", signal },
  ).then(
    (res) => {
      if (cacheKey !== null) saveOffline(cacheKey, res);
      return res;
    },
    (err: unknown) => {
      const cached = cacheKey !== null && isOfflineError(err) ? loadOffline<{ conversations: ConversationSummary[]; next_cursor: string | null }>(cacheKey) : null;
      if (cached !== null) return cached;
      throw err;
    },
  );
}

export interface MessageSearchResult {
  conversation_id: string;
  title: string;
  updated_at: string;
  message_id: string;
  role: "user" | "assistant";
  created_at: string;
  snippet: string;
}

// Sari chats ke messages mein shabd khojta hai. Server 2 se 100 characters maangta hai.
export function searchConversationMessages(
  token: string,
  q: string,
  signal?: AbortSignal,
): Promise<{ results: MessageSearchResult[] }> {
  const params = new URLSearchParams({ q });
  return requestJson(`/api/chat/history?${params.toString()}`, {
    token,
    method: "GET",
    signal,
  });
}

export function listMessages(
  token: string,
  conversationId: string,
  signal?: AbortSignal,
): Promise<{ conversation: ConversationSummary; messages: StoredMessage[] }> {
  const params = new URLSearchParams({ conversation_id: conversationId });
  const cacheKey = `chat:${conversationId}`;
  return requestJson<{ conversation: ConversationSummary; messages: StoredMessage[] }>(
    `/api/chat/history?${params.toString()}`,
    { token, method: "GET", signal },
  ).then(
    (res) => {
      saveOffline(cacheKey, res);
      return res;
    },
    (err: unknown) => {
      const cached = isOfflineError(err)
        ? loadOffline<{ conversation: ConversationSummary; messages: StoredMessage[] }>(cacheKey)
        : null;
      if (cached !== null) return cached;
      throw err;
    },
  );
}

export function createConversation(
  token: string,
  title?: string,
): Promise<{ conversation: ConversationSummary }> {
  return requestJson("/api/chat/history", {
    token,
    method: "POST",
    body: title !== undefined ? { title } : {},
  });
}

export function deleteConversation(
  token: string,
  conversationId: string,
): Promise<{ deleted: boolean; conversation_id: string }> {
  const params = new URLSearchParams({ conversation_id: conversationId });
  return requestJson(`/api/chat/history?${params.toString()}`, {
    token,
    method: "DELETE",
  });
}

// ---------------------------------------------------------------
// Experts: area ke partners (CSC, CA, वकील). Khaali list = "इस क्षेत्र में अभी उपलब्ध नहीं (Not Available)".
// Phone list mein nahi aata. Lead banne ke baad, consent ke baad, WhatsApp link se jaata hai.
// ---------------------------------------------------------------

export type PartnerCategory = "csc" | "ca" | "lawyer";

export interface ExpertView {
  id: string;
  name: string;
  category: PartnerCategory;
  city: string;
  verified: boolean;
  specialty: string;
  rating: number;
  ratingCount: number;
}

function isExpertView(value: unknown): value is ExpertView {
  if (typeof value !== "object" || value === null) return false;
  const v = value as Record<string, unknown>;
  return (
    typeof v.id === "string" &&
    typeof v.name === "string" &&
    (v.category === "csc" || v.category === "ca" || v.category === "lawyer") &&
    typeof v.city === "string" &&
    typeof v.verified === "boolean" &&
    typeof v.specialty === "string" &&
    typeof v.rating === "number" &&
    typeof v.ratingCount === "number"
  );
}

// Shahar ya pincode se partners. Net ya server error par error (khaali list nahi), taaki "उपलब्ध नहीं" galat na dikhe.
export async function getExperts(
  query: { city: string; pincode: string },
  signal?: AbortSignal,
): Promise<ExpertView[]> {
  const params = new URLSearchParams();
  if (query.city.trim() !== "") params.set("city", query.city.trim());
  if (query.pincode.trim() !== "") params.set("pincode", query.pincode.trim());

  let res: Response;
  try {
    res = await fetch(`${API_BASE}/api/experts?${params.toString()}`, {
      headers: { Accept: "application/json" },
      signal,
    });
  } catch (err) {
    if (isAbort(err)) throw err;
    throw new ApiClientError("internal", NETWORK_MESSAGE, true, null);
  }
  if (!res.ok) throw await errorFromResponse(res);

  const body = (await res.json()) as { experts?: unknown };
  return Array.isArray(body.experts) ? body.experts.filter(isExpertView) : [];
}

// Lead bhejo. Jawab mein WhatsApp link aata hai (us partner ka number, sawal ke saath).
export async function createExpertLead(
  token: string,
  partnerId: string,
  question: string,
): Promise<{ leadId: string; whatsappUrl: string }> {
  const body = await requestJson<{ lead_id: string; whatsapp_url: string }>("/api/experts/leads", {
    token,
    method: "POST",
    body: { partner_id: partnerId, question },
  });
  return { leadId: body.lead_id, whatsappUrl: body.whatsapp_url };
}

// 24 ghante purani, bina rating wali lead (ya null).
export async function getDueExpertRating(
  token: string,
): Promise<{ leadId: string; partnerName: string } | null> {
  const body = await requestJson<{ due: { lead_id: string; partner_name: string } | null }>(
    "/api/experts/leads/due-rating",
    { token, method: "GET" },
  );
  return body.due === null ? null : { leadId: body.due.lead_id, partnerName: body.due.partner_name };
}

export async function rateExpertLead(token: string, leadId: string, rating: number): Promise<void> {
  await requestJson<{ ok: boolean }>(`/api/experts/leads/${encodeURIComponent(leadId)}/rate`, {
    token,
    method: "POST",
    body: { rating },
  });
}

// ---------------------------------------------------------------
// Photo se form bharna (button: "📷 पर्ची/बिल से भरें", ⚡1)
// ---------------------------------------------------------------

export type VisionFormId = "udhar_reminder" | "profit_calculator";

export type VisionFillResult =
  | { found: true; fields: Record<string, string | number> }
  | { found: false; message: string };

export async function visionFillForm(
  token: string,
  form: VisionFormId,
  image: { mimeType: "image/jpeg" | "image/png" | "image/webp"; base64: string },
): Promise<VisionFillResult> {
  return requestJson<VisionFillResult>("/api/forms/vision-fill", {
    token,
    method: "POST",
    body: { form, image },
  });
}

// Chat ka naam badalna (sirf apni chat). Server par title 40 akshar tak kaata jaata hai.
export function renameConversation(
  token: string,
  conversationId: string,
  title: string,
): Promise<{ conversation_id: string; title: string }> {
  const params = new URLSearchParams({ conversation_id: conversationId });
  return requestJson(`/api/chat/history?${params.toString()}`, {
    token,
    method: "PATCH",
    body: { title },
  });
}

// ---------------------------------------------------------------
// ऐप की समीक्षा: हर यूज़र एक बार में 1-5 स्टार और छोटा कमेंट (बाद में बदल सकता है)।
export interface AppReview {
  rating: number;
  comment: string | null;
  updated_at: string;
}

export function getAppReview(token: string): Promise<{ review: AppReview | null }> {
  return requestJson("/api/app-review", { token, method: "GET" });
}

export function submitAppReview(
  token: string,
  rating: number,
  comment: string | null,
): Promise<{ review: AppReview }> {
  return requestJson("/api/app-review", { token, method: "POST", body: { rating, comment } });
}

// ---------------------------------------------------------------
// सार्वजनिक समीक्षा (लॉगिन के बिना) और admin मंज़ूरी।
export interface PublicAppReviews {
  count: number;
  average: number | null;
  reviews: { rating: number; comment: string; updated_at: string }[];
}

export async function getPublicAppReviews(signal?: AbortSignal): Promise<PublicAppReviews> {
  const res = await fetch(`${API_BASE}/api/app-review/public`, { signal });
  if (!res.ok) throw new Error(`reviews ${res.status}`);
  return (await res.json()) as PublicAppReviews;
}

export interface AdminAppReview {
  id: string;
  user_id: string;
  rating: number;
  comment: string | null;
  is_public: boolean;
  updated_at: string;
}

export function adminListAppReviews(token: string): Promise<{ reviews: AdminAppReview[] }> {
  return requestJson("/api/app-review/admin", { token, method: "GET" });
}

export function adminSetAppReviewPublic(
  token: string,
  id: string,
  isPublic: boolean,
): Promise<{ id: string; is_public: boolean }> {
  return requestJson("/api/app-review/admin", { token, method: "PATCH", body: { id, is_public: isPublic } });
}

// Agent ki apni Knowledge Files: upload ka text server chunks mein todta hai.
export interface AgentFile {
  id: string;
  name: string;
  char_count: number;
  chunk_count: number;
  created_at: string;
}

export function listAgentFiles(token: string, agentId: string): Promise<{ files: AgentFile[] }> {
  return requestJson(`/api/user/custom-agents/${encodeURIComponent(agentId)}/knowledge`, { token, method: "GET" });
}

export function addAgentFile(token: string, agentId: string, name: string, text: string): Promise<{ id: string; chunk_count: number }> {
  return requestJson(`/api/user/custom-agents/${encodeURIComponent(agentId)}/knowledge`, { token, method: "POST", body: { name, text } });
}

export function deleteAgentFile(token: string, agentId: string, fileId: string): Promise<{ ok: boolean }> {
  return requestJson(`/api/user/custom-agents/${encodeURIComponent(agentId)}/knowledge/${encodeURIComponent(fileId)}`, { token, method: "DELETE" });
}
