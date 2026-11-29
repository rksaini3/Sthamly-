// Sthamly AI web: शेड्यूल API client. Sab calls Worker /api/schedules par jaati hain.
// Supabase seedha nahi chhua jaata.

import { API_BASE } from "../lib/apiBase";

export type ScheduleStatus = "pending" | "running" | "done" | "failed" | "cancelled";

export interface Schedule {
  id: string;
  prompt: string;
  run_at: string;
  status: ScheduleStatus;
  conversation_id: string | null;
  error_code: string | null;
  created_at: string;
  completed_at: string | null;
}

export class ScheduleApiError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = "ScheduleApiError";
    this.status = status;
  }
}

const FALLBACK_MESSAGE = "कुछ गड़बड़ हो गई। कृपया दोबारा कोशिश करें।";

async function request<T>(
  token: string,
  method: "GET" | "POST" | "DELETE",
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
    res = await fetch(`${API_BASE}/api/schedules${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ScheduleApiError(0, "नेटवर्क की दिक्कत है। थोड़ी देर बाद कोशिश करें।");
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
    throw new ScheduleApiError(res.status, message);
  }
  return (await res.json()) as T;
}

export async function listSchedules(token: string): Promise<Schedule[]> {
  const data = await request<{ schedules: Schedule[] }>(token, "GET", "");
  return data.schedules;
}

export async function createSchedule(token: string, prompt: string, runAt: Date): Promise<Schedule> {
  const data = await request<{ schedule: Schedule }>(token, "POST", "", {
    prompt,
    run_at: runAt.toISOString(),
  });
  return data.schedule;
}

export async function cancelSchedule(token: string, id: string): Promise<void> {
  await request<unknown>(token, "DELETE", `/${id}`);
}
