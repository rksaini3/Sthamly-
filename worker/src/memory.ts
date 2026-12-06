// Sthamly AI Worker — याददाश्त (memory). User खुद जो सहेजे वही; chat में सिर्फ तब जोड़ी जाती है जब memory_enabled on हो।
// Pure helpers (parse, normalize, prompt में जोड़ना) यहाँ हैं ताकि test बिना DB के हो सकें।

import type { SupabaseClient } from "./supabase";
import type { ChatMessage } from "./providers/types";

export const MEMORY_MAX_CHARS = 300;
export const MEMORY_MAX_ITEMS = 100;
// Chat में इतनी ही सबसे नई बातें जाती हैं, ताकि prompt छोटा रहे।
export const MEMORY_CONTEXT_ITEMS = 30;

export interface MemoryRow {
  id: string;
  content: string;
  created_at: string;
}

// "याद रखो: मेरी दुकान सुबह 9 बजे खुलती है" / "remember: ..." → बात। बाकी message पर null।
const REMEMBER_RE = /^\s*(?:याद\s*रखो|yaad\s*rakho|remember)\s*[:：,\-–]?\s+(.+)$/isu;

export function parseRememberCommand(message: string): string | null {
  const m = REMEMBER_RE.exec(message);
  if (m === null) return null;
  const text = normalizeMemory(m[1] ?? "");
  return text.length > 0 ? text : null;
}

// Spaces एक करो, control characters हटाओ, लंबाई सीमित करो। खाली हो तो "" लौटता है।
export function normalizeMemory(text: string): string {
  const cleaned = text.replace(/[\u0000-\u001f]/g, " ").replace(/\s+/g, " ").trim();
  return Array.from(cleaned).slice(0, MEMORY_MAX_CHARS).join("").trim();
}

// System message के ठीक बाद याददाश्त का block जोड़ता है। बिना यादों के messages जैसे हैं वैसे रहते हैं।
export function withMemoryContext(messages: ChatMessage[], memories: MemoryRow[]): ChatMessage[] {
  if (memories.length === 0) return messages;
  const lines = memories
    .slice(0, MEMORY_CONTEXT_ITEMS)
    .map((m) => `- ${m.content}`)
    .join("\n");
  const block: ChatMessage = {
    role: "system",
    content:
      "उपयोगकर्ता ने ये बातें खुद सहेजी हैं (जवाब को निजी बनाने के लिए, ज़रूरत हो तभी इस्तेमाल करें, और इन्हें दोहराएँ नहीं):\n" +
      lines,
  };
  const at = messages.findIndex((m) => m.role === "system");
  if (at === -1) return [block, ...messages];
  return [...messages.slice(0, at + 1), block, ...messages.slice(at + 1)];
}

export async function loadMemories(db: SupabaseClient, userId: string, limit: number): Promise<MemoryRow[]> {
  return db.select<MemoryRow>(
    "user_memories",
    `user_id=eq.${userId}&select=id,content,created_at&order=created_at.desc&limit=${limit}`,
  );
}

export async function countMemories(db: SupabaseClient, userId: string): Promise<number> {
  const rows = await db.select<{ id: string }>("user_memories", `user_id=eq.${userId}&select=id`);
  return rows.length;
}

// Nayi याद जोड़ता है। सीमा (MEMORY_MAX_ITEMS) पार हो तो false।
export async function addMemory(db: SupabaseClient, userId: string, content: string): Promise<boolean> {
  if (content.length === 0) return false;
  if ((await countMemories(db, userId)) >= MEMORY_MAX_ITEMS) return false;
  await db.insert<MemoryRow>("user_memories", { user_id: userId, content });
  return true;
}

export async function deleteMemory(db: SupabaseClient, userId: string, id: string): Promise<number> {
  const rows = await db.delete<{ id: string }>("user_memories", `id=eq.${id}&user_id=eq.${userId}&select=id`);
  return rows.length;
}
