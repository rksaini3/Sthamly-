// Sthamly AI Worker: bheje gaye agent link ka PUBLIC preview. GET /api/public/agent-share/<token> (bina login).
// Sirf naam, starters, bhasha aur link ka access dikhta hai. Maalik ki koi nijee jaankari nahi.
import { previewAgentShare } from "../agentShare";
import { ApiError, toErrorResponse } from "../errors";
import type { Env } from "../env";
import { createSupabase } from "../supabase";

const PREFIX = "/api/public/agent-share/";

export async function handlePublicAgentShare(request: Request, env: Env): Promise<Response> {
  try {
    if (request.method !== "GET") throw new ApiError("invalid_request", "रास्ता नहीं मिला।");
    const token = new URL(request.url).pathname.slice(PREFIX.length);
    if (!/^[A-Za-z0-9_-]{8,128}$/.test(token)) throw new ApiError("invalid_request", "यह लिंक सही नहीं है।");

    const db = createSupabase(env);
    const info = await previewAgentShare(db, token);
    return new Response(JSON.stringify(info), {
      headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" },
    });
  } catch (err) {
    return toErrorResponse(err);
  }
}
