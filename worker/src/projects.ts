// Sthamly AI Worker — projects. Ek project = naam + instructions. Project ki chats mein instructions system message ki tarah jaate hain.
// Routes (user.ts se): GET/POST /api/user/projects, PATCH/DELETE /api/user/projects/<id>,
// PATCH /api/user/conversations/<id>/project. Har query user_id se filter.

import type { SupabaseClient } from "./supabase";
import { ApiError } from "./errors";
import type { ChatMessage } from "./providers/types";

export const PROJECT_MAX_COUNT = 5;
export const PROJECT_NAME_MAX = 60;
export const PROJECT_INSTRUCTIONS_MAX = 2000;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export interface ProjectRow {
  id: string;
  name: string;
  instructions: string;
  created_at: string;
  updated_at: string;
}

// Naam: spaces एक करो, खाली न हो, सीमा में हो।
export function cleanProjectName(value: unknown): string {
  if (typeof value !== "string") throw new ApiError("invalid_request", "प्रोजेक्ट का नाम लिखें।");
  const name = value.replace(/[\u0000-\u001f]/g, " ").replace(/\s+/g, " ").trim();
  if (name.length === 0) throw new ApiError("invalid_request", "प्रोजेक्ट का नाम लिखें।");
  if (Array.from(name).length > PROJECT_NAME_MAX) {
    throw new ApiError("invalid_request", `नाम ${PROJECT_NAME_MAX} अक्षर से ज़्यादा नहीं हो सकता।`);
  }
  return name;
}

// Instructions: control characters हटाओ (newline रखो), लंबाई सीमित।
export function cleanInstructions(value: unknown): string {
  if (typeof value !== "string") throw new ApiError("invalid_request", "निर्देश टेक्स्ट में हों।");
  const text = value.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "").trim();
  if (Array.from(text).length > PROJECT_INSTRUCTIONS_MAX) {
    throw new ApiError("invalid_request", `निर्देश ${PROJECT_INSTRUCTIONS_MAX} अक्षर से ज़्यादा नहीं हो सकते।`);
  }
  return text;
}

export function isProjectId(value: string): boolean {
  return UUID_RE.test(value);
}

// Chat ke messages mein project ke nirdesh system message ki tarah, pehle system message ke baad.
export function withProjectInstructions(messages: ChatMessage[], instructions: string | null): ChatMessage[] {
  const text = (instructions ?? "").trim();
  if (text.length === 0) return messages;
  const block: ChatMessage = {
    role: "system",
    content: "इस प्रोजेक्ट के निर्देश (हर जवाब में इनका पालन करें):\n" + text,
  };
  const at = messages.findIndex((m) => m.role === "system");
  if (at === -1) return [block, ...messages];
  return [...messages.slice(0, at + 1), block, ...messages.slice(at + 1)];
}

export async function listProjects(db: SupabaseClient, userId: string): Promise<ProjectRow[]> {
  return db.select<ProjectRow>(
    "chat_projects",
    `user_id=eq.${userId}&select=id,name,instructions,created_at,updated_at&order=created_at.asc`,
  );
}

export async function createProject(db: SupabaseClient, userId: string, name: string, instructions: string): Promise<ProjectRow> {
  const existing = await listProjects(db, userId);
  if (existing.length >= PROJECT_MAX_COUNT) {
    throw new ApiError("invalid_request", `आप ज़्यादा से ज़्यादा ${PROJECT_MAX_COUNT} प्रोजेक्ट बना सकते हैं।`);
  }
  const rows = await db.insert<ProjectRow>("chat_projects", { user_id: userId, name, instructions });
  const row = rows[0];
  if (!row) throw new ApiError("internal");
  return row;
}

export async function updateProject(
  db: SupabaseClient,
  userId: string,
  id: string,
  patch: { name?: string; instructions?: string },
): Promise<ProjectRow> {
  const rows = await db.update<ProjectRow>(
    "chat_projects",
    `id=eq.${id}&user_id=eq.${userId}&select=id,name,instructions,created_at,updated_at`,
    { ...patch, updated_at: new Date().toISOString() },
  );
  const row = rows[0];
  if (!row) throw new ApiError("invalid_request", "यह प्रोजेक्ट नहीं मिला।");
  return row;
}

// Project हटने पर उसकी chats हटती नहीं; project_id database में null हो जाता है (FK on delete set null).
export async function deleteProject(db: SupabaseClient, userId: string, id: string): Promise<number> {
  const rows = await db.delete<{ id: string }>("chat_projects", `id=eq.${id}&user_id=eq.${userId}&select=id`);
  return rows.length;
}

// Chat ko project se jodo ya hatao (projectId null = hatao). Project ka malik hona zaroori.
export async function assignConversationProject(
  db: SupabaseClient,
  userId: string,
  conversationId: string,
  projectId: string | null,
): Promise<void> {
  if (projectId !== null) {
    const owned = await db.select<{ id: string }>("chat_projects", `id=eq.${projectId}&user_id=eq.${userId}&select=id`);
    if (owned.length === 0) throw new ApiError("invalid_request", "यह प्रोजेक्ट नहीं मिला।");
  }
  const rows = await db.update<{ id: string }>(
    "conversations",
    `id=eq.${conversationId}&user_id=eq.${userId}&select=id`,
    { project_id: projectId },
  );
  if (rows.length === 0) throw new ApiError("invalid_request", "यह चैट नहीं मिली।");
}

// Chat ke liye project ke nirdesh (agar chat kisi project mein ho).
export async function loadConversationInstructions(
  db: SupabaseClient,
  userId: string,
  conversationId: string,
): Promise<string | null> {
  const convs = await db.select<{ project_id: string | null }>(
    "conversations",
    `id=eq.${conversationId}&user_id=eq.${userId}&select=project_id`,
  );
  const projectId = convs[0]?.project_id ?? null;
  if (projectId === null) return null;
  const projects = await db.select<{ instructions: string }>(
    "chat_projects",
    `id=eq.${projectId}&user_id=eq.${userId}&select=instructions`,
  );
  return projects[0]?.instructions ?? null;
}
