// Sthamly AI Worker — chat share link.
// Owner: POST /api/user/share, GET|DELETE /api/user/share/<conversation_id> (login ke saath, user.ts se).
// Public: GET /api/share/<token> (bina login). Link par SNAPSHOT dikhta hai: share ke waqt tak ki baatein,
// sirf role aur text. Tasveer, file, user id ya email kabhi nahi jaata.

import { createSupabase, type SupabaseClient } from "./supabase";
import { ApiError, toErrorResponse } from "./errors";
import type { Env } from "./env";

export const SHARE_MAX_MESSAGES = 200;
const SHARE_TOKEN_BYTES = 18;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const TOKEN_RE = /^[A-Za-z0-9_-]{20,64}$/;

export interface SnapshotMessage {
  role: "user" | "assistant";
  content: string;
}

export interface Snapshot {
  messages: SnapshotMessage[];
  truncated: boolean;
}

// Unguessable token: 18 random bytes, base64url (24 characters).
export function newShareToken(random: Uint8Array = crypto.getRandomValues(new Uint8Array(SHARE_TOKEN_BYTES))): string {
  let binary = "";
  for (const b of random) binary += String.fromCharCode(b);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export function isShareToken(value: string): boolean {
  return TOKEN_RE.test(value);
}

export function isUuid(value: string): boolean {
  return UUID_RE.test(value);
}

// Khaali sandesh hata kar, purane se naye ki taraf, SHARE_MAX_MESSAGES tak. Zyada ho to truncated.
export function buildSnapshot(rows: { role: string; content: string }[]): Snapshot {
  const kept: SnapshotMessage[] = [];
  for (const r of rows) {
    const content = r.content.trim();
    if (content.length === 0) continue;
    if (r.role !== "user" && r.role !== "assistant") continue;
    kept.push({ role: r.role, content });
  }
  return {
    messages: kept.slice(0, SHARE_MAX_MESSAGES),
    truncated: kept.length > SHARE_MAX_MESSAGES,
  };
}

interface ConversationRow {
  id: string;
  title: string | null;
}

interface MessageRow {
  role: string;
  content: string;
}

interface ShareRow {
  token: string;
}

interface PublicShareRow {
  title: string;
  snapshot: Snapshot;
  created_at: string;
}

function requireUuid(value: string): void {
  if (!isUuid(value)) throw new ApiError("invalid_request", "चैट की ID सही नहीं है।");
}

// Owner: chat ka link banao. Pehla active link (agar ho) band karke naya snapshot.
export async function createShare(
  db: SupabaseClient,
  userId: string,
  conversationId: string,
): Promise<{ token: string }> {
  requireUuid(conversationId);

  const convs = await db.select<ConversationRow>(
    "conversations",
    `id=eq.${conversationId}&user_id=eq.${userId}&select=id,title`,
  );
  const conv = convs[0];
  if (!conv) throw new ApiError("invalid_request", "यह चैट नहीं मिली।");

  const rows = await db.select<MessageRow>(
    "messages",
    `conversation_id=eq.${conversationId}&select=role,content&order=created_at.asc,role.asc&limit=${SHARE_MAX_MESSAGES + 1}`,
  );
  const snapshot = buildSnapshot(rows);
  if (snapshot.messages.length === 0) throw new ApiError("invalid_request", "इस चैट में साझा करने लायक कुछ नहीं है।");

  await revokeShare(db, userId, conversationId);

  const token = newShareToken();
  await db.insert<ShareRow>("share_links", {
    user_id: userId,
    conversation_id: conversationId,
    token,
    title: (conv.title ?? "").trim() || "Sthamly चैट",
    snapshot,
  });
  return { token };
}

// Owner: active link band karo. Kitne bande, ye ginti lautati hai.
export async function revokeShare(db: SupabaseClient, userId: string, conversationId: string): Promise<number> {
  requireUuid(conversationId);
  const rows = await db.update<ShareRow>(
    "share_links",
    `user_id=eq.${userId}&conversation_id=eq.${conversationId}&revoked_at=is.null`,
    { revoked_at: new Date().toISOString() },
  );
  return rows.length;
}

// Owner: is chat ka active token (ya null).
export async function getActiveShare(
  db: SupabaseClient,
  userId: string,
  conversationId: string,
): Promise<string | null> {
  requireUuid(conversationId);
  const rows = await db.select<ShareRow>(
    "share_links",
    `user_id=eq.${userId}&conversation_id=eq.${conversationId}&revoked_at=is.null&select=token`,
  );
  return rows[0]?.token ?? null;
}

// Public: token se snapshot. Band ya galat token par error (ek hi sandesh, taaki pata na chale kaun sa).
export async function readPublicShare(db: SupabaseClient, token: string): Promise<PublicShareRow> {
  if (!isShareToken(token)) throw new ApiError("invalid_request", "यह लिंक बंद है या मौजूद नहीं।");
  const rows = await db.select<PublicShareRow>(
    "share_links",
    `token=eq.${token}&revoked_at=is.null&select=title,snapshot,created_at`,
  );
  const row = rows[0];
  if (!row) throw new ApiError("invalid_request", "यह लिंक बंद है या मौजूद नहीं।");
  return row;
}

// Public route: GET /api/share/<token>. Login nahi chahiye. Cache nahi, search engine index nahi.
export async function handleShare(request: Request, env: Env): Promise<Response> {
  const traceId = crypto.randomUUID();
  try {
    const db = createSupabase(env);
    const { pathname } = new URL(request.url);
    if (request.method !== "GET") throw new ApiError("invalid_request", "रास्ता नहीं मिला।");
    const token = pathname.slice("/api/share/".length);
    const row = await readPublicShare(db, token);
    return new Response(
      JSON.stringify({
        title: row.title,
        created_at: row.created_at,
        messages: row.snapshot.messages,
        truncated: row.snapshot.truncated,
      }),
      {
        status: 200,
        headers: {
          "Content-Type": "application/json; charset=utf-8",
          "Cache-Control": "no-store",
          "X-Robots-Tag": "noindex, nofollow",
        },
      },
    );
  } catch (err) {
    return toErrorResponse(err, traceId);
  }
}
