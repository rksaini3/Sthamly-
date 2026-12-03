// Sthamly AI Worker: guest mode (login se pehle kuch messages)
// Guest ko login ke bina chat karne diya jaata hai, lekin limit ke saath.
// Do counters: guestId (browser ka) aur hashed IP (network ka). Dono mein se koi bhi limit paar kare to rok.
// Counters Durable Object mein hain (daily-limiter.ts), din ke hisaab se (UTC). Guest ki chat database mein save nahi hoti.
// IP kabhi plain text mein store nahi hota: sirf TOKEN_ENCRYPTION_KEY ke saath SHA-256 hash.

import type { Env } from "./env";
import { ApiError } from "./errors";
import { reserveDailySlot, type ReserveSlot } from "./daily-limiter";

// Guest ke liye limits. Web ke ChatPage.tsx mein bhi GUEST_MESSAGES_PER_DAY yahi hona chahiye.
// Guest ko chhota "trailer" jawab milta hai (routes/chat.ts). Lamba aur poora jawab login par.
export const GUEST_MESSAGES_PER_DAY = 6;
export const GUEST_IP_MESSAGES_PER_DAY = 25;

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export interface GuestIdentity {
  guestId: string;
  ipHash: string;
}

// Aaj ka din UTC mein, jaise 2026-11-19.
function utcDay(now: Date): string {
  return now.toISOString().slice(0, 10);
}

// SHA-256 hex. Salt ke taur par TOKEN_ENCRYPTION_KEY, taaki IP ka hash bahar se pehchana na jaaye.
async function hashWithSalt(value: string, salt: string): Promise<string> {
  const data = new TextEncoder().encode(`${salt}:${value}`);
  const digest = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

// Request se guest ki pehchan. Guest ID header mein hona zaroori hai, warna guest nahi maana jaata.
export async function identifyGuest(request: Request, env: Env): Promise<GuestIdentity> {
  const guestId = request.headers.get("X-Guest-Id");
  if (guestId === null || !UUID_RE.test(guestId)) {
    throw new ApiError("unauthenticated", "आगे बात जारी रखने के लिए लॉग-इन करें।");
  }

  // Cloudflare har request mein asli client IP deta hai. Na mile to "unknown" (sab ek saath ginte hain).
  const ip = request.headers.get("CF-Connecting-IP") ?? "unknown";
  const ipHash = await hashWithSalt(ip.toLowerCase(), env.TOKEN_ENCRYPTION_KEY);

  return { guestId: guestId.toLowerCase(), ipHash };
}

// Guest ka ek message reserve karta hai. Limit paar ho to 'unauthenticated' (login maango).
// Ginti Durable Object (DAILY_LIMITER) mein hoti hai: check aur badhana ek saath, isliye tez clicks se
// GUEST_MESSAGES_PER_DAY se zyada mufat call nahi hote. Pehle guest ki ginti, phir IP ki: guest ki limit khatam ho to
// shared IP ka kota bekaar nahi jalta. Ginti request accept hote hi badhti hai, provider fail ho to bhi.
// Ye jaan-boojh kar sahi hai: guest ko retry karke limit bypass nahi karne dena.
export async function reserveGuestMessage(
  env: Env,
  identity: GuestIdentity,
  now: Date = new Date(),
): Promise<{ remaining: number }> {
  const day = utcDay(now);
  const limitMessage = "आज के मुफ़्त संदेश खत्म हो गए हैं। आगे बात जारी रखने के लिए लॉग-इन करें।";

  let guest: ReserveSlot;
  let ip: ReserveSlot;
  try {
    guest = await reserveDailySlot(env, `guest:${identity.guestId}`, day, GUEST_MESSAGES_PER_DAY);
    if (!guest.allowed) throw new ApiError("unauthenticated", limitMessage);
    ip = await reserveDailySlot(env, `ip:${identity.ipHash}`, day, GUEST_IP_MESSAGES_PER_DAY);
  } catch (err) {
    if (err instanceof ApiError) throw err;
    // Limiter chal na paaye to guest ko mufat call na mile (fail-closed).
    throw new ApiError("internal");
  }
  if (!ip.allowed) throw new ApiError("unauthenticated", limitMessage);

  return { remaining: Math.max(0, GUEST_MESSAGES_PER_DAY - guest.count) };
}
