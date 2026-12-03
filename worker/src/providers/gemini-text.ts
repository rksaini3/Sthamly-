// Sthamly AI Worker: Gemini text helper (prompt sudharna aur hindi se angrezi anuvad).
// Tasveer ka kaam yahan nahi hota: wo sab Cloudflare par hai. Key header mein jaati hai. Raw error ya user text log nahi hota.

import type { Env } from "../env";

export const GEMINI_TEXT_MODEL = "gemini-2.5-flash-lite";
const GEMINI_BASE = "https://generativelanguage.googleapis.com/v1beta/models";

export async function askGeminiText(
  env: Env,
  opts: { system: string; user: string; maxTokens: number; signal: AbortSignal },
): Promise<string | null> {
  const key = env.GEMINI_API_KEY;
  if (!key) return null;
  try {
    const res = await fetch(`${GEMINI_BASE}/${GEMINI_TEXT_MODEL}:generateContent`, {
      method: "POST",
      headers: { "x-goog-api-key": key, "Content-Type": "application/json" },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: opts.system }] },
        contents: [{ role: "user", parts: [{ text: opts.user }] }],
        generationConfig: { maxOutputTokens: opts.maxTokens, temperature: 0.2 },
      }),
      signal: opts.signal,
    });
    if (!res.ok) {
      await res.body?.cancel().catch(() => {});
      console.error(JSON.stringify({ event: "gemini_text_failed", status: res.status }));
      return null;
    }
    const body = (await res.json()) as { candidates?: { content?: { parts?: { text?: unknown }[] } }[] };
    const parts = body.candidates?.[0]?.content?.parts ?? [];
    const text = parts.map((p) => (typeof p.text === "string" ? p.text : "")).join("").trim();
    return text.length > 0 ? text : null;
  } catch {
    console.error(JSON.stringify({ event: "gemini_text_failed", reason: "network" }));
    return null;
  }
}
