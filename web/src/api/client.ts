import { API_BASE } from "../lib/apiBase";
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
  provider_unavailable: "अभी AI सेवा उपलब्ध नहीं है। थोड़ी देर बाद कोशिश करें।",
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
  language: "hi" | "hinglish" | "en";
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
  // Role mode. Na ho to server 'general' maanta hai.
  mode?: "general" | "shop" | "study" | "legal" | "creator";
  // Bhasha: auto ya chuni hui. Server is hisaab se jawab deta hai.
  language?: "hi" | "hinglish" | "en";
}

export interface StreamChatHandlers {
  onDelta: (text: string) => void;
  onDone: (meta: ChatDoneMeta) => void;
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

    if (name === "delta") {
      if (typeof obj.text === "string") handlers.onDelta(obj.text);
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

export function updateProfile(
  token: string,
  patch: Partial<Pick<ProfileView, "display_name" | "language" | "history_enabled" | "memory_enabled">>,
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
  return requestJson(`/api/chat/history${query ? `?${query}` : ""}`, {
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
  return requestJson(`/api/chat/history?${params.toString()}`, {
    token,
    method: "GET",
    signal,
  });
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
// Experts (FAB se khulne wali sheet). Endpoint na ho, net na ho ya galat jawab: khaali list.
// UI khaali list ko "अभी उपलब्ध नहीं" dikhata hai, error nahi.
// ---------------------------------------------------------------

export interface ExpertView {
  id: string;
  name: string;
  photoUrl: string | null;
  verified: boolean;
  specialty: string;
  rating: number;
  ratingCount: number;
  avgReplyMinutes: number;
  feeEstimate: string;
  // Sirf chune jaane par, consent ke baad, call ya WhatsApp ke liye. Khaali ho to button band.
  phone: string | null;
}

function isExpertView(value: unknown): value is ExpertView {
  if (typeof value !== "object" || value === null) return false;
  const v = value as Record<string, unknown>;
  return (
    typeof v.id === "string" &&
    typeof v.name === "string" &&
    typeof v.verified === "boolean" &&
    typeof v.specialty === "string" &&
    typeof v.rating === "number" &&
    typeof v.ratingCount === "number" &&
    typeof v.avgReplyMinutes === "number" &&
    typeof v.feeEstimate === "string" &&
    (typeof v.photoUrl === "string" || v.photoUrl === null) &&
    (typeof v.phone === "string" || v.phone === null)
  );
}

export async function getExperts(token: string | null, signal?: AbortSignal): Promise<ExpertView[]> {
  try {
    const headers: Record<string, string> = { Accept: "application/json" };
    if (token !== null) headers.Authorization = `Bearer ${token}`;
    const res = await fetch(`${API_BASE}/api/experts`, { headers, signal });
    if (!res.ok) return [];
    const body: unknown = await res.json();
    if (typeof body !== "object" || body === null) return [];
    const list = (body as { experts?: unknown }).experts;
    return Array.isArray(list) ? list.filter(isExpertView) : [];
  } catch {
    return [];
  }
}```

## `web/src/api/create.ts`

```ts
import { API_BASE } from "../lib/apiBase";
// Sthamly AI web: creation API client (Blueprint 4.0, ek creation flow)
// Chaar types: image, slides, website, document. Sab ek hi endpoint /api/create par.
// Sirf login user. Token zaroori hai (guest ko banane ki ijazat nahi).
// Download link Worker se aata hai (1 ghanta). Web kabhi Supabase storage ko seedha nahi chhoota.
// Website ka preview sandbox iframe mein hoga (CreatePage mein), yahan sirf HTML lautana.


export const CREATE_KINDS = ["image", "slides", "website", "document"] as const;
export type CreateKind = (typeof CREATE_KINDS)[number];

export const KIND_LABELS: Record<CreateKind, string> = {
  image: "तस्वीर",
  slides: "प्रेज़ेंटेशन",
  website: "वेबसाइट",
  document: "दस्तावेज़",
};

const ERROR_CODES = [
  "unauthenticated",
  "rate_limited",
  "budget_exceeded",
  "plan_required",
  "provider_unavailable",
  "tool_denied",
  "invalid_request",
  "internal",
] as const;

type ErrorCode = (typeof ERROR_CODES)[number];

const FALLBACK_MESSAGE: Record<ErrorCode, string> = {
  unauthenticated: "बनाने के लिए पहले लॉग-इन करें।",
  rate_limited: "थोड़ी देर बाद कोशिश करें।",
  budget_exceeded: "आज की सीमा पूरी हो गई। कल फिर कोशिश करें या प्लान बदलें।",
  plan_required: "यह सुविधा आपके प्लान में नहीं है।",
  provider_unavailable: "अभी बन नहीं पा रहा। थोड़ी देर बाद कोशिश करें।",
  tool_denied: "यह कार्रवाई अनुमति नहीं है।",
  invalid_request: "अनुरोध सही नहीं है।",
  internal: "कुछ गड़बड़ हो गई। कृपया दोबारा कोशिश करें।",
};

export class CreateApiError extends Error {
  readonly code: ErrorCode;
  readonly retryable: boolean;

  constructor(code: ErrorCode, message: string, retryable: boolean) {
    super(message);
    this.name = "CreateApiError";
    this.code = code;
    this.retryable = retryable;
  }
}

export type CreateStatus = "pending" | "ready" | "failed";

export interface CreatedFile {
  id: string;
  kind: CreateKind;
  status: CreateStatus;
  title: string;
  mime_type: string | null;
  size_bytes: number | null;
  created_at: string;
  expires_at: string;
}

export interface CreateResult {
  file: CreatedFile;
  download_url: string;
  request_id: string;
}

export interface CreateInput {
  kind: CreateKind;
  prompt: string;
  // Khaali ho to Worker prompt se title banata hai.
  title?: string;
  // Har baar naya key. Retry par dobara banana aur dobara paisa nahi lagta.
  idempotencyKey: string;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isAbort(err: unknown): boolean {
  return err instanceof DOMException && err.name === "AbortError";
}

function toErrorCode(value: unknown): ErrorCode {
  return typeof value === "string" && (ERROR_CODES as readonly string[]).includes(value)
    ? (value as ErrorCode)
    : "internal";
}

// Worker ka error body: { error: { code, message, retryable } }. Galat ho to 'internal'.
async function errorFrom(res: Response): Promise<CreateApiError> {
  let body: unknown = null;
  try {
    body = await res.json();
  } catch {
    body = null;
  }

  const inner = isRecord(body) && isRecord(body.error) ? body.error : null;
  const code = toErrorCode(inner?.code);
  const message =
    inner && typeof inner.message === "string" && inner.message.length > 0
      ? inner.message
      : FALLBACK_MESSAGE[code];
  const retryable = inner !== null && inner.retryable === true;

  return new CreateApiError(code, message, retryable);
}

// Ek JSON request. Non-2xx par CreateApiError. Network fail par 'internal' (retry layak).
async function requestJson<T>(
  path: string,
  opts: {
    token: string;
    method: "GET" | "POST" | "DELETE";
    body?: unknown;
    headers?: Record<string, string>;
    signal?: AbortSignal;
  },
): Promise<T> {
  const headers: Record<string, string> = {
    Authorization: `Bearer ${opts.token}`,
    Accept: "application/json",
    ...(opts.headers ?? {}),
  };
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
    throw new CreateApiError("internal", FALLBACK_MESSAGE.internal, true);
  }

  if (!res.ok) throw await errorFrom(res);
  return (await res.json()) as T;
}

// Nayi cheez banata hai. Lamba time lag sakta hai (slides, website: kuch dekar minute tak).
// UI mein progress dikhayein, aur Stop ke liye signal dein.
export function createFile(
  token: string,
  input: CreateInput,
  signal?: AbortSignal,
): Promise<CreateResult> {
  return requestJson<CreateResult>("/api/create", {
    token,
    method: "POST",
    body: {
      kind: input.kind,
      prompt: input.prompt,
      ...(input.title !== undefined ? { title: input.title } : {}),
    },
    headers: { "Idempotency-Key": input.idempotencyKey },
    signal,
  });
}

// Meri files (failed aur hatai hui ke bina), naye pehle.
export function listFiles(
  token: string,
  signal?: AbortSignal,
): Promise<{ files: CreatedFile[] }> {
  return requestJson<{ files: CreatedFile[] }>("/api/create", {
    token,
    method: "GET",
    signal,
  });
}

// Signed download link. Har download ya preview se pehle naya lein, kyunki 1 ghante mein expire hota hai.
export async function getDownloadUrl(
  token: string,
  fileId: string,
  signal?: AbortSignal,
): Promise<string> {
  const res = await requestJson<{ download_url: string }>(`/api/create/${fileId}/url`, {
    token,
    method: "GET",
    signal,
  });
  return res.download_url;
}

// Meri file hatao. Worker database row aur storage object dono hatata hai.
export function deleteFile(
  token: string,
  fileId: string,
  signal?: AbortSignal,
): Promise<{ deleted: boolean; file_id: string }> {
  return requestJson<{ deleted: boolean; file_id: string }>(`/api/create/${fileId}`, {
    token,
    method: "DELETE",
    signal,
  });
}

// Website aur slides ka preview: HTML text chahiye (sandbox iframe ke srcdoc mein dalne ke liye).
// Signed link se HTML fetch karte hain. Link Supabase ka hai, isliye ye browser se seedha fetch hota hai.
export async function fetchHtmlPreview(url: string, signal?: AbortSignal): Promise<string> {
  const res = await fetch(url, { method: "GET", signal });
  if (!res.ok) {
    throw new CreateApiError("internal", FALLBACK_MESSAGE.internal, true);
  }
  return res.text();
}

// Document (markdown) ka text: same tarah signed link se.
export const fetchTextFile = fetchHtmlPreview;

// Download: signed link browser mein naye tab ya download ke roop mein kholta hai.
export async function openDownload(token: string, fileId: string, filename: string): Promise<void> {
  const url = await getDownloadUrl(token, fileId);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.rel = "noopener";
  document.body.appendChild(a);
  a.click();
  a.remove();
}

// Extension file type se: slides aur website html, document md, image uske mime se.
export function extensionFor(kind: CreateKind, mimeType: string | null): string {
  if (kind === "document") return "md";
  if (kind === "slides" || kind === "website") return "html";
  if (mimeType === "image/jpeg") return "jpg";
  if (mimeType === "image/webp") return "webp";
  return "png";
}```

## `web/src/api/documentChat.ts`

```ts
import { API_BASE } from "../lib/apiBase";
// Sthamly AI web: chat mein PDF bhejne ka API. Sirf login user.
// Worker: POST /api/document-chat/ask. Jawab mein AI ka text hota hai (sawal ka jawab ya summary).

import { ApiClientError, type ErrorCode } from "./client";


const KNOWN_CODES: readonly ErrorCode[] = [
  "unauthenticated",
  "rate_limited",
  "budget_exceeded",
  "plan_required",
  "provider_unavailable",
  "tool_denied",
  "invalid_request",
  "internal",
];

const FALLBACK: Partial<Record<ErrorCode, string>> = {
  unauthenticated: "पहले लॉग-इन करें।",
  rate_limited: "आज PDF के सवालों की सीमा पूरी हो गई। कल फिर कोशिश करें।",
  budget_exceeded: "अभी सेवा व्यस्त है। थोड़ी देर बाद कोशिश करें।",
  provider_unavailable: "PDF अभी नहीं पढ़ी जा सकी। थोड़ी देर बाद कोशिश करें।",
  invalid_request: "यह PDF इस्तेमाल नहीं हो सकी।",
};

export interface DocumentChatResult {
  text: string;
  request_id: string;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function toCode(value: unknown): ErrorCode {
  return KNOWN_CODES.find((c) => c === value) ?? "internal";
}

// Worker ka error body: { error: { code, message, retryable, request_id } }.
async function errorFrom(res: Response): Promise<ApiClientError> {
  let body: unknown = null;
  try {
    body = await res.json();
  } catch {
    body = null;
  }
  const inner = isRecord(body) && isRecord(body.error) ? body.error : null;
  const code = toCode(inner?.code);
  const message =
    inner && typeof inner.message === "string" && inner.message.length > 0
      ? inner.message
      : (FALLBACK[code] ?? `PDF नहीं पढ़ी जा सकी। (त्रुटि ${res.status})`);
  const retryable = inner && typeof inner.retryable === "boolean" ? inner.retryable : false;
  const requestId = inner && typeof inner.request_id === "string" ? inner.request_id : null;
  return new ApiClientError(code, message, retryable, requestId);
}

// PDF (data URL) aur prompt bhejta hai. Jawab mein AI ka text milta hai.
export async function askDocument(
  token: string,
  input: { pdfDataUrl: string; prompt: string; signal?: AbortSignal },
): Promise<DocumentChatResult> {
  let res: Response;
  try {
    res = await fetch(`${API_BASE}/api/document-chat/ask`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ pdf: input.pdfDataUrl, prompt: input.prompt }),
      signal: input.signal,
    });
  } catch {
    throw new ApiClientError("internal", "नेटवर्क में दिक्कत है। दोबारा कोशिश करें।", true, null);
  }

  if (!res.ok) throw await errorFrom(res);

  const body: unknown = await res.json();
  if (!isRecord(body) || typeof body.text !== "string") {
    throw new ApiClientError("internal", "जवाब समझ नहीं आया। दोबारा कोशिश करें।", true, null);
  }
  return { text: body.text, request_id: typeof body.request_id === "string" ? body.request_id : "" };
}```

## `web/src/api/imageChat.ts`

```ts
import { API_BASE } from "../lib/apiBase";
// Sthamly AI web: chat mein tasveer bhejne ka API. Sirf login user.
// Worker: POST /api/image-chat/edit. intent: "auto" (server prompt dekhe), "ask" (text jawab), "edit", "remove_bg".

import { ApiClientError, type ErrorCode } from "./client";


const KNOWN_CODES: readonly ErrorCode[] = [
  "unauthenticated",
  "rate_limited",
  "budget_exceeded",
  "credits_exhausted",
  "plan_required",
  "provider_unavailable",
  "tool_denied",
  "invalid_request",
  "internal",
];

const FALLBACK: Partial<Record<ErrorCode, string>> = {
  unauthenticated: "पहले लॉग-इन करें।",
  budget_exceeded: "आज की तस्वीरों की सीमा पूरी हो गई। कल फिर कोशिश करें।",
  credits_exhausted: "आपके क्रेडिट खत्म हो गए हैं। प्लान बदलें या बूस्टर लें।",
  provider_unavailable: "तस्वीर अभी नहीं बन पाई। थोड़ी देर बाद कोशिश करें।",
  invalid_request: "यह तस्वीर इस्तेमाल नहीं हो सकती।",
};

export type ImageIntent = "auto" | "ask" | "edit" | "remove_bg";

// Worker jawab ka shape. Sawal mein file और download_url null हो सकते हैं, सिर्फ़ text आता है।
export interface ImageChatResult {
  file: {
    id: string;
    kind: "image";
    title: string;
    mime_type: string;
    size_bytes: number;
    status: "ready";
  } | null;
  download_url: string | null;
  text: string | null;
  request_id: string;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function toCode(value: unknown): ErrorCode {
  return KNOWN_CODES.find((c) => c === value) ?? "internal";
}

// Worker ka error body: { error: { code, message, retryable, request_id } }.
async function errorFrom(res: Response): Promise<ApiClientError> {
  let body: unknown = null;
  try {
    body = await res.json();
  } catch {
    body = null;
  }
  const inner = isRecord(body) && isRecord(body.error) ? body.error : null;
  const code = toCode(inner?.code);
  const message =
    inner && typeof inner.message === "string" && inner.message.length > 0
      ? inner.message
      : (FALLBACK[code] ?? `तस्वीर नहीं बन सकी। (त्रुटि ${res.status})`);
  const retryable = inner && typeof inner.retryable === "boolean" ? inner.retryable : false;
  const requestId = inner && typeof inner.request_id === "string" ? inner.request_id : null;
  return new ApiClientError(code, message, retryable, requestId);
}

// Tasveer (data URL) aur prompt bhejta hai. Jawab mein text, ya edit ki hui tasveer ka link.
export async function editImageInChat(
  token: string,
  input: { imageDataUrl: string; prompt: string; intent: ImageIntent; signal?: AbortSignal },
): Promise<ImageChatResult> {
  let res: Response;
  try {
    res = await fetch(`${API_BASE}/api/image-chat/edit`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ image: input.imageDataUrl, prompt: input.prompt, intent: input.intent }),
      signal: input.signal,
    });
  } catch {
    throw new ApiClientError("internal", "नेटवर्क में दिक्कत है। दोबारा कोशिश करें।", true, null);
  }

  if (!res.ok) throw await errorFrom(res);

  const body: unknown = await res.json();
  if (!isRecord(body) || typeof body.request_id !== "string") {
    throw new ApiClientError("internal", "जवाब समझ नहीं आया। दोबारा कोशिश करें।", true, null);
  }

  const text = typeof body.text === "string" && body.text.length > 0 ? body.text : null;
  const downloadUrl = typeof body.download_url === "string" ? body.download_url : null;

  const ok =
    input.intent === "ask"
      ? text !== null
      : input.intent === "auto"
        ? text !== null || downloadUrl !== null
        : downloadUrl !== null;
  if (!ok) {
    throw new ApiClientError("internal", "जवाब समझ नहीं आया। दोबारा कोशिश करें।", true, null);
  }

  return {
    file: isRecord(body.file) ? (body.file as unknown as ImageChatResult["file"]) : null,
    download_url: downloadUrl,
    text,
    request_id: body.request_id,
  };
}```

## `web/src/api/imageTools.ts`

```ts
import { API_BASE } from "../lib/apiBase";
// Sthamly AI web: tasveer ke tools ka API (background hatana). Sirf login user.
// Worker: POST /api/image-tools/remove-background. Jawab seedha PNG hota hai, koi JSON nahi.

import { ApiClientError, type ErrorCode } from "./client";


const FALLBACK: Record<string, string> = {
  unauthenticated: "पहले लॉग-इन करें।",
  rate_limited: "आज की सीमा पूरी हो गई। कल फिर कोशिश करें।",
  budget_exceeded: "अभी सेवा व्यस्त है। थोड़ी देर बाद कोशिश करें।",
  invalid_request: "यह तस्वीर इस्तेमाल नहीं हो सकती।",
};

function toCode(value: unknown): ErrorCode {
  const known: ErrorCode[] = [
    "unauthenticated",
    "rate_limited",
    "budget_exceeded",
    "plan_required",
    "provider_unavailable",
    "tool_denied",
    "invalid_request",
    "internal",
  ];
  return known.find((c) => c === value) ?? "internal";
}

// Worker ka error body: { error: { code, message, retryable, request_id } }.
async function errorFrom(res: Response): Promise<ApiClientError> {
  let body: unknown = null;
  try {
    body = await res.json();
  } catch {
    body = null;
  }
  const inner =
    typeof body === "object" && body !== null && "error" in body
      ? (body as { error: unknown }).error
      : null;
  const obj = typeof inner === "object" && inner !== null ? (inner as Record<string, unknown>) : null;
  const code = toCode(obj?.code);
  const message =
    obj && typeof obj.message === "string" && obj.message.length > 0
      ? obj.message
      : (FALLBACK[code] ?? `फ़ोटो नहीं बदली जा सकी। (त्रुटि ${res.status})`);
  const retryable = obj && typeof obj.retryable === "boolean" ? obj.retryable : false;
  const requestId = obj && typeof obj.request_id === "string" ? obj.request_id : null;
  return new ApiClientError(code, message, retryable, requestId);
}

// Data URL (JPEG/PNG/WEBP) bhejta hai, aur background hata kar PNG Blob wapas laata hai.
export async function removeBackground(token: string, imageDataUrl: string): Promise<Blob> {
  let res: Response;
  try {
    res = await fetch(`${API_BASE}/api/image-tools/remove-background`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ image: imageDataUrl }),
    });
  } catch {
    throw new ApiClientError("internal", "नेटवर्क में दिक्कत है। दोबारा कोशिश करें।", true, null);
  }

  if (!res.ok) throw await errorFrom(res);
  return res.blob();
}```

## `web/src/api/images.ts`

```ts
import { API_BASE } from "../lib/apiBase";
// Sthamly AI web: image API client (Blueprint 4.0, Phase 1, image banana)
// Sirf login user. Token zaroori hai (guest ke liye image nahi, Blueprint section 4).
// Image banana, list, download link (1 ghante wala signed link Worker se), aur delete.
// Web kabhi Supabase storage ko seedha nahi chhoota. Sab Worker ke zariye.
// Worker ke error codes wahi hain jo api/client.ts mein hain: unknown code 'internal' ban jaata hai.


const ERROR_CODES = [
  "unauthenticated",
  "rate_limited",
  "budget_exceeded",
  "plan_required",
  "provider_unavailable",
  "tool_denied",
  "invalid_request",
  "internal",
] as const;

type ErrorCode = (typeof ERROR_CODES)[number];

const FALLBACK_MESSAGE: Record<ErrorCode, string> = {
  unauthenticated: "पहले लॉग-इन करें।",
  rate_limited: "थोड़ी देर बाद कोशिश करें।",
  budget_exceeded: "आज की सीमा पूरी हो गई। कल फिर कोशिश करें।",
  plan_required: "यह सुविधा आपके प्लान में नहीं है।",
  provider_unavailable: "अभी तस्वीर नहीं बन पा रही। थोड़ी देर बाद कोशिश करें।",
  tool_denied: "यह कार्रवाई अनुमति नहीं है।",
  invalid_request: "अनुरोध सही नहीं है।",
  internal: "कुछ गड़बड़ हो गई। कृपया दोबारा कोशिश करें।",
};

export class ImageApiError extends Error {
  readonly code: ErrorCode;
  readonly retryable: boolean;

  constructor(code: ErrorCode, message: string, retryable: boolean) {
    super(message);
    this.name = "ImageApiError";
    this.code = code;
    this.retryable = retryable;
  }
}

export type ImageStatus = "pending" | "ready" | "failed";

export interface ImageFile {
  id: string;
  kind: "image";
  status: ImageStatus;
  title: string;
  mime_type: string | null;
  size_bytes: number | null;
  created_at: string;
  expires_at: string;
}

export interface CreateImageResult {
  file: ImageFile;
  download_url: string;
  request_id: string;
}

export interface CreateImageInput {
  prompt: string;
  title?: string;
  // Har bار naya key: retry par Gemini dobara nahi chalta, aur paisa dobara nahi lagta.
  idempotencyKey: string;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function toErrorCode(value: unknown): ErrorCode {
  return typeof value === "string" && (ERROR_CODES as readonly string[]).includes(value)
    ? (value as ErrorCode)
    : "internal";
}

// Worker ka error body: { error: { code, message, retryable } }. Galat ho to 'internal'.
async function errorFrom(res: Response): Promise<ImageApiError> {
  let body: unknown = null;
  try {
    body = await res.json();
  } catch {
    body = null;
  }

  const inner = isRecord(body) && isRecord(body.error) ? body.error : null;
  const code = toErrorCode(inner?.code);
  const message =
    inner && typeof inner.message === "string" && inner.message.length > 0
      ? inner.message
      : FALLBACK_MESSAGE[code];
  const retryable = inner !== null && inner.retryable === true;

  return new ImageApiError(code, message, retryable);
}

function isAbort(err: unknown): boolean {
  return err instanceof DOMException && err.name === "AbortError";
}

// Ek JSON request. Non-2xx par ImageApiError.
async function requestJson<T>(
  path: string,
  opts: {
    token: string;
    method: "GET" | "POST" | "DELETE";
    body?: unknown;
    headers?: Record<string, string>;
    signal?: AbortSignal;
  },
): Promise<T> {
  const headers: Record<string, string> = {
    Authorization: `Bearer ${opts.token}`,
    Accept: "application/json",
    ...(opts.headers ?? {}),
  };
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
    throw new ImageApiError("internal", FALLBACK_MESSAGE.internal, true);
  }

  if (!res.ok) throw await errorFrom(res);
  return (await res.json()) as T;
}

// Nayi image banata hai. Ek hi call, jo poora flow Worker par chalata hai.
// Lamba time lag sakta hai (kuch seconds), isliye UI mein loading dikhayein.
export function createImage(
  token: string,
  input: CreateImageInput,
  signal?: AbortSignal,
): Promise<CreateImageResult> {
  return requestJson<CreateImageResult>("/api/images", {
    token,
    method: "POST",
    body: {
      prompt: input.prompt,
      ...(input.title !== undefined ? { title: input.title } : {}),
    },
    headers: { "Idempotency-Key": input.idempotencyKey },
    signal,
  });
}

// User ki sari images (failed ke bina). Naya pehle.
export function listImages(
  token: string,
  signal?: AbortSignal,
): Promise<{ files: ImageFile[] }> {
  return requestJson<{ files: ImageFile[] }>("/api/images", {
    token,
    method: "GET",
    signal,
  });
}

// Signed download link lene ke liye. Link 1 ghante mein expire hota hai,
// isliye dekhne ya download se pehle naya link maangein.
export async function getDownloadUrl(
  token: string,
  fileId: string,
  signal?: AbortSignal,
): Promise<string> {
  const res = await requestJson<{ download_url: string }>(`/api/images/${fileId}/url`, {
    token,
    method: "GET",
    signal,
  });
  return res.download_url;
}

// Image hatana. Worker database row aur storage object dono hatata hai.
export function deleteImage(
  token: string,
  fileId: string,
  signal?: AbortSignal,
): Promise<{ deleted: boolean; file_id: string }> {
  return requestJson<{ deleted: boolean; file_id: string }>(`/api/images/${fileId}`, {
    token,
    method: "DELETE",
    signal,
  });
}

// Download: link lekar browser mein naye tab mein kholta hai (signed link, koi header nahi chahiye).
export async function openDownload(token: string, fileId: string, filename: string): Promise<void> {
  const url = await getDownloadUrl(token, fileId);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.rel = "noopener";
  document.body.appendChild(a);
  a.click();
  a.remove();
}```

## `web/src/api/notebook.ts`

```ts
import { API_BASE } from "../lib/apiBase";
// Sthamly AI web: notebook API client. Sab calls Worker /api/notebook par jaati hain.
// Token zaroori hai. Feature band ho to ya koi galti ho to Hindi message milta hai, Supabase seedha nahi chhua jaata.


export interface Note {
  id: string;
  title: string;
  body: string;
  created_at: string;
  updated_at: string;
}

export class NotebookApiError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = "NotebookApiError";
    this.status = status;
  }
}

const FALLBACK_MESSAGE = "कुछ गड़बड़ हो गई। कृपया दोबारा कोशिश करें।";

async function request<T>(
  token: string,
  method: "GET" | "POST" | "PATCH" | "DELETE",
  path: string,
  body?: unknown,
): Promise<T> {
  const headers: Record<string, string> = {
    Authorization: `Bearer ${token}`,
    Accept: "application/json",
  };
  if (body !== undefined) headers["Content-Type"] = "application/json";

  let res: Response;
  try {
    res = await fetch(`${API_BASE}/api/notebook${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new NotebookApiError(0, FALLBACK_MESSAGE);
  }

  if (!res.ok) {
    let message = FALLBACK_MESSAGE;
    try {
      const data = (await res.json()) as { message?: unknown; error?: { message?: unknown } };
      const text = typeof data.message === "string" ? data.message : data.error?.message;
      if (typeof text === "string" && text.trim() !== "") message = text;
    } catch {
      // Body JSON nahi hai to fallback message.
    }
    throw new NotebookApiError(res.status, message);
  }

  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}

export async function listNotes(token: string): Promise<Note[]> {
  const data = await request<{ notes: Note[] }>(token, "GET", "");
  return data.notes;
}

export async function createNote(token: string): Promise<Note> {
  const data = await request<{ note: Note }>(token, "POST", "", { title: "", body: "" });
  return data.note;
}

export async function saveNote(
  token: string,
  id: string,
  patch: { title?: string; body?: string },
): Promise<Note> {
  const data = await request<{ note: Note }>(token, "PATCH", `/${id}`, patch);
  return data.note;
}

export async function removeNote(token: string, id: string): Promise<void> {
  await request<void>(token, "DELETE", `/${id}`);
}