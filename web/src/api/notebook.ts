// Sthamly AI web: notebook API client. Sab calls Worker /api/notebook par jaati hain.
// Token zaroori hai. Feature band ho to ya koi galti ho to Hindi message milta hai, Supabase seedha nahi chhua jaata.

const API_BASE = (import.meta.env.VITE_API_BASE ?? "").replace(/\/+$/, "");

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