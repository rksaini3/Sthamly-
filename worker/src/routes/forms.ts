// Sthamly AI Worker: POST /api/forms/vision-fill { form, image: { mimeType, base64 } }
// Pehle saaf form khulta hai; "📷 पर्ची/बिल से भरें" dabane par hi ye call hoti hai.
// ⚡1 tabhi katta hai jab kam se kam ek khaana bhara ho. Login user ke liye.

import { authenticate } from "../auth";
import { assertCredits, CREDITS_CHAT, spendCredits } from "../credits";
import type { Env } from "../env";
import { ApiError } from "../errors";
import { buildFormPrompt, isFormId, parseImageInput, sanitizeFormFields } from "../form-fill";
import { askImageAnswer } from "../providers/vision-ask";
import { createSupabase } from "../supabase";

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" },
  });
}

export async function handleForms(request: Request, env: Env): Promise<Response> {
  const url = new URL(request.url);
  if (url.pathname !== "/api/forms/vision-fill" || request.method !== "POST") {
    throw new ApiError("invalid_request", "रास्ता नहीं मिला।");
  }

  const user = await authenticate(request, env);

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    throw new ApiError("invalid_request", "अनुरोध सही नहीं है।");
  }
  const obj = (typeof body === "object" && body !== null ? body : {}) as Record<string, unknown>;
  if (!isFormId(obj.form)) throw new ApiError("invalid_request", "यह फ़ॉर्म पहचाना नहीं गया।");
  const image = parseImageInput(obj.image);
  if (image === null) throw new ApiError("invalid_request", "फ़ोटो सही नहीं है (JPG, PNG या WebP, 2 MB तक)।");

  const db = createSupabase(env);
  await assertCredits(db, user.id, CREDITS_CHAT);

  let answerText: string;
  try {
    const answer = await askImageAnswer(env, {
      question: buildFormPrompt(obj.form),
      image,
      signal: request.signal,
    });
    answerText = answer.text;
  } catch (err) {
    if (err instanceof ApiError) throw err;
    throw new ApiError("provider_unavailable", "फ़ोटो पढ़ने में दिक्कत हुई। थोड़ी देर बाद फिर कोशिश करें।");
  }

  const fields = sanitizeFormFields(obj.form, answerText);
  if (Object.keys(fields).length === 0) {
    return json({ found: false, message: "पर्ची साफ़ नहीं दिखी। साफ़ फ़ोटो लें या हाथ से भरें। क्रेडिट नहीं कटा।" });
  }

  await spendCredits(db, user.id, CREDITS_CHAT, `form_vision:${crypto.randomUUID()}`);
  return json({ found: true, fields });
}
