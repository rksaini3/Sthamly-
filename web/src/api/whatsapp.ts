// Sthamly AI web: WhatsApp channel ka client. Worker /api/whatsapp/* par jaata hai.
// Code sirf 10 minute chalta hai; WhatsApp par "LINK 123456" bhejna hota hai.

import { API_BASE } from "../lib/apiBase";

export interface WhatsappStatus {
  linked: boolean;
  last4: string | null;
}

export interface WhatsappLinkCode {
  code: string;
  expires_at: string;
}

export class WhatsappError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "WhatsappError";
  }
}

async function request<T>(token: string, method: "GET" | "POST" | "DELETE", path: string): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${API_BASE}/api/whatsapp${path}`, {
      method,
      headers: { Authorization: `Bearer ${token}`, Accept: "application/json" },
    });
  } catch {
    throw new WhatsappError("नेटवर्क की दिक्कत है। थोड़ी देर बाद कोशिश करें।");
  }
  if (!res.ok) {
    let message = "कुछ गड़बड़ हो गई। कृपया दोबारा कोशिश करें।";
    try {
      const data = (await res.json()) as { error?: { message?: unknown } };
      if (typeof data.error?.message === "string" && data.error.message.length > 0) message = data.error.message;
    } catch {
      // JSON nahi: default message
    }
    throw new WhatsappError(message);
  }
  return (await res.json()) as T;
}

export function getWhatsappStatus(token: string): Promise<WhatsappStatus> {
  return request<WhatsappStatus>(token, "GET", "/status");
}

export function createWhatsappLinkCode(token: string): Promise<WhatsappLinkCode> {
  return request<WhatsappLinkCode>(token, "POST", "/link-code");
}

export function unlinkWhatsapp(token: string): Promise<{ ok: boolean }> {
  return request<{ ok: boolean }>(token, "DELETE", "/link");
}
