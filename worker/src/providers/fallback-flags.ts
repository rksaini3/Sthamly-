// Sthamly AI Worker: fallback on/off. Gemini fallback sirf ENABLE_GEMINI_FALLBACK="true" par chalta hai.
// Default band: pehle Cloudflare ke free models, billing ke baad Gemini on karenge.
import type { Env } from "../env";

export function geminiFallbackOn(env: Env): boolean {
  return (env as { ENABLE_GEMINI_FALLBACK?: string }).ENABLE_GEMINI_FALLBACK === "true";
}
