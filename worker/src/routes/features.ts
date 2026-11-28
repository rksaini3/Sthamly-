// GET /api/features: login user ke liye kaun se feature chalu hain. Guest ko sab band milta hai.
// Web par ye jawab kuch second cache hota hai. Koi galti ho to bhi 200 aata hai, sab band ke saath.

import { authenticate } from "../auth";
import { loadConfig, type Env } from "../env";
import { ApiError, toErrorResponse } from "../errors";
import { featuresFor } from "../features";
import { createSupabase } from "../supabase";

export async function handleFeatures(request: Request, env: Env): Promise<Response> {
  const traceId = crypto.randomUUID();
  try {
    if (request.method !== "GET") {
      throw new ApiError("invalid_request", "सिर्फ़ GET चलता है।");
    }
    loadConfig(env);
    const db = createSupabase(env);

    let userId: string | null = null;
    try {
      userId = (await authenticate(request, env)).id;
    } catch {
      userId = null;
    }

    const features = await featuresFor(db, userId);
    return new Response(JSON.stringify({ features }), {
      status: 200,
      headers: { "Content-Type": "application/json", "Cache-Control": "private, no-store" },
    });
  } catch (err) {
    return toErrorResponse(err, traceId);
  }
}