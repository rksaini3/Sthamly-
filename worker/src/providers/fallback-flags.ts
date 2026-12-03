// Sthamly AI Worker: fallback on/off. Gemini fallback DEFAULT CHALU hai; ENABLE_GEMINI_FALLBACK="false" par band.
import type { Env } from "../env";

export function geminiFallbackOn(env: Env): boolean {
  return (env as { ENABLE_GEMINI_FALLBACK?: string }).ENABLE_GEMINI_FALLBACK !== "false";
}
