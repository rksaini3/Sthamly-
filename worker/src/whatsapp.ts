// Sthamly AI worker: WhatsApp channel ke madadgaar kaam.
// Webhook ki signature check, inbound message ka parse, link code, lamba jawab tukdon mein, aur Meta Graph API par bhejna/download.
// Log mein kabhi message, phone ya token nahi jaata; sirf event aur error ka naam.

import type { Env } from "./env";
import { sha256Hex } from "./optimizer/keys";

const GRAPH_VERSION = "v21.0";
const SEND_TIMEOUT_MS = 15_000;
const MEDIA_TIMEOUT_MS = 30_000;
// WhatsApp text ki seema 4096 akshar; thoda kam rakhte hain.
export const WA_TEXT_MAX = 3500;
export const LINK_CODE_TTL_MS = 10 * 60 * 1000;

export type InboundKind = "text" | "audio" | "image" | "other";

export interface InboundMessage {
  waId: string;
  messageId: string;
  kind: InboundKind;
  text?: string;
  mediaId?: string;
  mimeType?: string;
  caption?: string;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

// X-Hub-Signature-256: "sha256=<hex>" ka HMAC raw body par. Tulna constant-time.
export async function verifySignature(appSecret: string, rawBody: string, header: string | null): Promise<boolean> {
  if (!header || !header.startsWith("sha256=")) return false;
  const given = header.slice("sha256=".length).toLowerCase();
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(appSecret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(rawBody));
  const expected = Array.from(new Uint8Array(sig))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
  if (given.length !== expected.length) return false;
  let diff = 0;
  for (let i = 0; i < expected.length; i++) diff |= expected.charCodeAt(i) ^ given.charCodeAt(i);
  return diff === 0;
}

// Meta webhook payload se sirf messages nikaalta hai. Status updates aur galat shape chhod diye jaate hain.
export function parseInbound(body: unknown): InboundMessage[] {
  const out: InboundMessage[] = [];
  if (!isRecord(body) || !Array.isArray(body.entry)) return out;
  for (const entry of body.entry) {
    if (!isRecord(entry) || !Array.isArray(entry.changes)) continue;
    for (const change of entry.changes) {
      if (!isRecord(change) || !isRecord(change.value) || !Array.isArray(change.value.messages)) continue;
      for (const msg of change.value.messages) {
        if (!isRecord(msg) || typeof msg.from !== "string" || typeof msg.id !== "string") continue;
        const base = { waId: msg.from, messageId: msg.id };
        if (msg.type === "text" && isRecord(msg.text) && typeof msg.text.body === "string") {
          out.push({ ...base, kind: "text", text: msg.text.body });
        } else if (msg.type === "audio" && isRecord(msg.audio) && typeof msg.audio.id === "string") {
          out.push({
            ...base,
            kind: "audio",
            mediaId: msg.audio.id,
            mimeType: typeof msg.audio.mime_type === "string" ? msg.audio.mime_type : "audio/ogg",
          });
        } else if (msg.type === "image" && isRecord(msg.image) && typeof msg.image.id === "string") {
          out.push({
            ...base,
            kind: "image",
            mediaId: msg.image.id,
            mimeType: typeof msg.image.mime_type === "string" ? msg.image.mime_type : "image/jpeg",
            caption: typeof msg.image.caption === "string" ? msg.image.caption : undefined,
          });
        } else {
          out.push({ ...base, kind: "other" });
        }
      }
    }
  }
  return out;
}

// "LINK 123456" ko pehchanta hai. Aur kuch nahi.
export function parseLinkCode(text: string): string | null {
  const m = /^\s*LINK\s+(\d{6})\s*$/i.exec(text);
  return m ? (m[1] ?? null) : null;
}

export function generateLinkCode(): string {
  const buf = new Uint32Array(1);
  crypto.getRandomValues(buf);
  return String((buf[0] ?? 0) % 1_000_000).padStart(6, "0");
}

export function hashLinkCode(code: string): Promise<string> {
  return sha256Hex(`whatsapp-link:${code}`);
}

// Lamba jawab tukdon mein, lines ya spaces par todta hai.
export function splitForWhatsApp(text: string, max = WA_TEXT_MAX): string[] {
  const clean = text.trim();
  if (clean.length <= max) return clean.length > 0 ? [clean] : [];
  const parts: string[] = [];
  let rest = clean;
  while (rest.length > max) {
    let cut = rest.lastIndexOf("\n", max);
    if (cut < max / 2) cut = rest.lastIndexOf(" ", max);
    if (cut < max / 2) cut = max;
    parts.push(rest.slice(0, cut).trim());
    rest = rest.slice(cut).trim();
  }
  if (rest.length > 0) parts.push(rest);
  return parts.filter((p) => p.length > 0);
}

function graphToken(env: Env): string | null {
  return env.WHATSAPP_TOKEN ?? null;
}

// Ek text message bhejta hai. Failure par log karke chup rehta hai (webhook ko 200 hi jaana hai).
export async function sendText(env: Env, to: string, body: string): Promise<boolean> {
  const token = graphToken(env);
  const phoneNumberId = env.WHATSAPP_PHONE_NUMBER_ID;
  if (!token || !phoneNumberId) {
    console.error(JSON.stringify({ event: "whatsapp_send_not_configured" }));
    return false;
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), SEND_TIMEOUT_MS);
  try {
    const res = await fetch(`https://graph.facebook.com/${GRAPH_VERSION}/${phoneNumberId}/messages`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({ messaging_product: "whatsapp", to, type: "text", text: { body, preview_url: false } }),
      signal: controller.signal,
    });
    if (!res.ok) {
      console.error(JSON.stringify({ event: "whatsapp_send_failed", status: res.status }));
      return false;
    }
    return true;
  } catch (err) {
    console.error(JSON.stringify({ event: "whatsapp_send_error", error_name: err instanceof Error ? err.name : "unknown" }));
    return false;
  } finally {
    clearTimeout(timer);
  }
}

export async function sendReply(env: Env, to: string, text: string): Promise<void> {
  for (const part of splitForWhatsApp(text)) {
    const ok = await sendText(env, to, part);
    if (!ok) return;
  }
}

// Media ID se bytes: pehle Graph se URL, phir usi URL par Bearer token ke saath download.
export async function downloadMedia(env: Env, mediaId: string): Promise<{ bytes: ArrayBuffer; mimeType: string | null }> {
  const token = graphToken(env);
  if (!token) throw new Error("whatsapp_not_configured");
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), MEDIA_TIMEOUT_MS);
  try {
    const meta = await fetch(`https://graph.facebook.com/${GRAPH_VERSION}/${encodeURIComponent(mediaId)}`, {
      headers: { Authorization: `Bearer ${token}` },
      signal: controller.signal,
    });
    if (!meta.ok) throw new Error("whatsapp_media_meta_failed");
    const info = (await meta.json()) as { url?: unknown; mime_type?: unknown };
    if (typeof info.url !== "string") throw new Error("whatsapp_media_url_missing");
    const file = await fetch(info.url, {
      headers: { Authorization: `Bearer ${token}` },
      signal: controller.signal,
    });
    if (!file.ok) throw new Error("whatsapp_media_download_failed");
    const bytes = await file.arrayBuffer();
    return { bytes, mimeType: typeof info.mime_type === "string" ? info.mime_type : null };
  } finally {
    clearTimeout(timer);
  }
}

export function toBase64(buf: ArrayBuffer): string {
  const bytes = new Uint8Array(buf);
  let bin = "";
  const CHUNK = 0x8000;
  for (let i = 0; i < bytes.length; i += CHUNK) {
    bin += String.fromCharCode(...bytes.subarray(i, i + CHUNK));
  }
  return btoa(bin);
}
