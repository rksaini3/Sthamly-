// Sthamly AI web: API key client. Sab calls Worker /api/keys par jaati hain.
// Plain key sirf create ke waqt milti hai; list mein sirf prefix dikhta hai.

import { API_BASE } from "../lib/apiBase";

export interface ApiKeyRow {
  id: string;
  name: string;
  key_prefix: string;
  created_at: string;
  last_used_at: string | null;
}

export interface CreatedApiKey {
  id: string;
  name: string;
  key_prefix: string;
  key: string;
}

export class ApiKeyError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = "ApiKeyError";
    this.status = status;
  }
}

const FALLBACK_MESSAGE = "कुछ गड़बड़ हो गई। कृपया दोबारा कोशिश करें।";

async function request<T>(token: string, method: "GET" | "POST" | "DELETE", path: string, body?: unknown): Promise<T> {
  const headers: Record<string, string> = {
    Authorization: `Bearer ${token}`,
    Accept: "application/json",
  };
  if (body !== undefined) headers["Content-Type"] = "application/json";

  let res: Response;
  try {
    res = await fetch(`${API_BASE}/api/keys${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiKeyError(0, "नेटवर्क की दिक्कत है। थोड़ी देर बाद कोशिश करें।");
  }

  if (!res.ok) {
    let message = FALLBACK_MESSAGE;
    try {
      const data: unknown = await res.json();
      const err = typeof data === "object" && data !== null ? (data as { error?: unknown }).error : undefined;
      const msg = typeof err === "object" && err !== null ? (err as { message?: unknown }).message : undefined;
      if (typeof msg === "string" && msg.length > 0) message = msg;
    } catch {
      // JSON nahi: fallback message
    }
    throw new ApiKeyError(res.status, message);
  }
  return (await res.json()) as T;
}

export interface ApiMonthlyUsage {
  plan: string;
  used: number;
  cap: number | null; // null: is plan par mahine ki limit nahi, sirf roz ki
}

export interface ApiKeysResponse {
  keys: ApiKeyRow[];
  monthly: ApiMonthlyUsage;
  wallet_paise: number;
}

export async function listApiKeys(token: string): Promise<ApiKeysResponse> {
  return request<ApiKeysResponse>(token, "GET", "");
}

export async function createApiKey(token: string, name: string): Promise<CreatedApiKey> {
  return request<CreatedApiKey>(token, "POST", "", { name });
}

export async function revokeApiKey(token: string, id: string): Promise<void> {
  await request<unknown>(token, "DELETE", `/${id}`);
}
