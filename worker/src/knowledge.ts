// Team ki Knowledge Files: text ko chhote hisson (chunks) mein todna, upload ki jaanch, aur sawal se mile hisse chun kar chat mein dena.
// Milan Postgres full-text search (simple config) se hota hai. Embeddings abhi nahi, isliye koi extra API kharch nahi.

import { ApiError } from "./errors";
import type { SupabaseClient } from "./supabase";

export const CHUNK_CHARS = 1000;
export const CHUNK_OVERLAP = 120;
// 10 MB ka UTF-8 text (Hindi mein ~3 bytes/akshar) lagbhag 3.3 lakh se 30 lakh akshar tak; 30 lakh ki seema.
export const MAX_FILE_CHARS = 3_000_000;
export const MAX_FILES_PER_ORG = 50;
export const MAX_NAME_CHARS = 200;
export const KNOWLEDGE_CONTEXT_CHUNKS = 4;

// Text ko ~size akshar ke hisson mein todta hai. Shabd ke beech mein nahi katta (jahan mumkin ho).
// Agla hissa pichhle ke aakhri overlap akshar se shuru hota hai, taaki vakya na kate.
export function chunkText(text: string, size = CHUNK_CHARS, overlap = CHUNK_OVERLAP): string[] {
  const clean = text
    .replace(/\r\n?/g, "\n")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
  if (clean.length === 0) return [];

  const out: string[] = [];
  let start = 0;
  while (start < clean.length) {
    let end = Math.min(start + size, clean.length);
    if (end < clean.length) {
      const segment = clean.slice(start, end);
      const breakAt = Math.max(segment.lastIndexOf("\n"), segment.lastIndexOf(" "));
      if (breakAt > size * 0.5) end = start + breakAt;
    }
    const piece = clean.slice(start, end).trim();
    if (piece.length > 0) out.push(piece);
    if (end >= clean.length) break;
    start = Math.max(end - overlap, start + 1);
  }
  return out;
}

export interface KnowledgeUpload {
  name: string;
  text: string;
}

// Upload ka data jaanchta hai. Galat ho to ApiError, bina kisi cheez ko badle.
export function parseKnowledgeUpload(body: Record<string, unknown>): KnowledgeUpload {
  const name = typeof body.name === "string" ? body.name.trim() : "";
  if (name.length < 1 || name.length > MAX_NAME_CHARS) {
    throw new ApiError("invalid_request", `फ़ाइल का नाम 1 से ${MAX_NAME_CHARS} अक्षर का हो।`);
  }
  const text = typeof body.text === "string" ? body.text : "";
  if (text.length > MAX_FILE_CHARS) {
    throw new ApiError("invalid_request", "फ़ाइल बहुत बड़ी है। छोटी फ़ाइलें अपलोड करें।");
  }
  if (text.trim().length === 0) {
    throw new ApiError("invalid_request", "फ़ाइल में पढ़ने लायक text नहीं है।");
  }
  return { name, text };
}

// Login user kis sangathan mein hai (ek user ek hi sangathan mein). Nahi ho to null.
export async function loadOrgIdForUser(db: SupabaseClient, userId: string): Promise<string | null> {
  const rows = await db.select<{ org_id: string }>("org_members", `user_id=eq.${userId}&select=org_id&limit=1`);
  return rows[0]?.org_id ?? null;
}

// Sawal ke liye sabse milte hisse (org ke andar hi). Khaali sawal ya kuch na mile to khaali list.
export async function searchOrgKnowledge(
  db: SupabaseClient,
  orgId: string,
  query: string,
): Promise<{ file_name: string; content: string }[]> {
  const q = query.trim().slice(0, 500);
  if (q.length === 0) return [];
  return db.rpc<{ file_name: string; content: string }[]>("search_org_knowledge", {
    p_org: orgId,
    p_query: q,
    p_limit: KNOWLEDGE_CONTEXT_CHUNKS,
  });
}

// System message ke baad Team ki fileon ke hisse jodta hai. Khaali ho to messages jaise hain waise rehte hain.
export function withKnowledgeContext<M extends { role: string; content: string }>(
  messages: M[],
  chunks: { file_name: string; content: string }[],
): M[] {
  if (chunks.length === 0) return messages;
  const lines = chunks
    .map((c) => `[${c.file_name}]\n${c.content}`)
    .join("\n\n");
  const block = {
    role: "system",
    content:
      "नीचे इस संगठन की साझा फ़ाइलों के कुछ हिस्से हैं। सवाल से सीधे जुड़े हों तो इन्हीं पर आधारित जवाब दें, और स्रोत की फ़ाइल का नाम लें। " +
      "जो हिस्से सवाल से न जुड़ें उन्हें अनदेखा करें:\n\n" +
      lines,
  } as unknown as M;
  const at = messages.findIndex((m) => m.role === "system");
  if (at === -1) return [block, ...messages];
  return [...messages.slice(0, at + 1), block, ...messages.slice(at + 1)];
}

export const MAX_FILES_PER_AGENT = 20;

// Agent ki apni fileon mein se sawal ke milte hisse.
export async function searchAgentKnowledge(
  db: SupabaseClient,
  agentId: string,
  query: string,
): Promise<{ file_name: string; content: string }[]> {
  const q = query.trim().slice(0, 500);
  if (q.length === 0) return [];
  return db.rpc<{ file_name: string; content: string }[]>("search_agent_knowledge", {
    p_agent: agentId,
    p_query: q,
    p_limit: KNOWLEDGE_CONTEXT_CHUNKS,
  });
}

// Agent ki har file ke shuruaati hisse (jahan paper/vishay ki soochi hoti hai) hamesha context mein jaate hain,
// taaki AI puri file ka dhaancha jaane bhale sawal ka sirf ek hissa na dekhe.
export const AGENT_INDEX_CHUNKS_PER_FILE = 4;
export const AGENT_INDEX_CHUNKS_MAX = 8;

export interface KnowledgeChunk {
  file_name: string;
  content: string;
}

// File-wise shuruaati hisse. Sabse nayi file pehle; har file ke hisse chunk_index ke kram mein.
export async function loadAgentIndexChunks(db: SupabaseClient, agentId: string): Promise<KnowledgeChunk[]> {
  const files = await db.select<{ id: string; name: string }>(
    "agent_knowledge_files",
    `agent_id=eq.${agentId}&select=id,name&order=created_at.desc&limit=${MAX_FILES_PER_AGENT}`,
  );
  if (files.length === 0) return [];
  const chunks = await db.select<{ file_id: string; chunk_index: number; content: string }>(
    "agent_knowledge_chunks",
    `agent_id=eq.${agentId}&chunk_index=lt.${AGENT_INDEX_CHUNKS_PER_FILE}&select=file_id,chunk_index,content` +
      `&limit=${MAX_FILES_PER_AGENT * AGENT_INDEX_CHUNKS_PER_FILE}`,
  );
  const out: KnowledgeChunk[] = [];
  for (const file of files) {
    const mine = chunks
      .filter((c) => c.file_id === file.id)
      .sort((a, b) => a.chunk_index - b.chunk_index);
    for (const c of mine) {
      if (out.length >= AGENT_INDEX_CHUNKS_MAX) return out;
      out.push({ file_name: file.name, content: c.content });
    }
  }
  return out;
}

// Index ke hisse pehle, phir sawal se mile hisse; ek hi hisse do baar na jaaye.
export function mergeKnowledgeChunks(index: KnowledgeChunk[], searched: KnowledgeChunk[]): KnowledgeChunk[] {
  const seen = new Set<string>();
  const out: KnowledgeChunk[] = [];
  for (const c of [...index, ...searched]) {
    const key = `${c.file_name}\u0000${c.content}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(c);
  }
  return out;
}
