// Sthamly worker: model khud tay karta hai ki message user ke jude hue app ka kaam hai ya nahi.
// Shabdon ki list ki jagah ye use hota hai jab user ke paas koi app jud chuki ho.
// Koi galti ya timeout ho to null: caller shabd wali pehchan par wapas jaata hai.

import type { Env } from "../env";
import { askGroqText } from "../providers/groq-text";

const MODEL = "openai/gpt-oss-120b";
const MAX_TOKENS = 220;
const TIMEOUT_MS = 4000;

export function appIntentSystem(toolkits: string[]): string {
  return [
    "Decide whether the user's chat message asks you to do something in one of their connected apps.",
    `Connected apps: ${toolkits.join(", ")}.`,
    "Answer YES only if the user wants an action or a lookup in those apps (calendar, email, sheets, drive, notes, etc.).",
    "Answer NO for greetings, general questions, opinions, or anything that does not need those apps.",
    "The message may be in Hindi, Hinglish or English, with spelling mistakes.",
    "Reply with exactly one word: YES or NO.",
  ].join("\n");
}

// Model ke jawab se: true (app ka kaam), false (nahi), null (samajh nahi aaya).
export function parseAppIntent(raw: string): boolean | null {
  const word = raw.trim().toUpperCase().replace(/[^A-Z]/g, " ").trim().split(/\s+/)[0] ?? "";
  if (word === "YES") return true;
  if (word === "NO") return false;
  return null;
}

export async function classifyAppIntent(
  env: Env,
  message: string,
  toolkits: string[],
): Promise<boolean | null> {
  if (!env.GROQ_API_KEY || toolkits.length === 0) return null;
  try {
    const raw = await askGroqText(env, {
      model: MODEL,
      system: appIntentSystem(toolkits),
      user: message.slice(0, 800),
      maxTokens: MAX_TOKENS,
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    return parseAppIntent(raw);
  } catch {
    return null;
  }
}
