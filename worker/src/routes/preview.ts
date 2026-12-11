// Sthamly AI Worker: chat ke HTML code block ka preview. POST /api/preview { html } (login zaroori).
// Ye HTML ek "website" file ban kar save hota hai, phir /api/app/<id> par sandbox CSP ke saath chalta hai.
// Tailwind aur icon CDN us CSP mein allowed hain; chat ka page nahi badalta.
import { authenticate } from "../auth";
import { ApiError, toErrorResponse } from "../errors";
import type { Env } from "../env";
import { createSupabase } from "../supabase";
import { textBytes, uploadObject } from "../storage";
import { markReady } from "./create";

export const PREVIEW_MAX_BYTES = 1_000_000;

export async function handlePreview(request: Request, env: Env): Promise<Response> {
  try {
    if (request.method !== "POST") throw new ApiError("invalid_request", "रास्ता नहीं मिला।");
    const user = await authenticate(request, env);

    const body = (await request.json().catch(() => null)) as { html?: unknown } | null;
    const html = typeof body?.html === "string" ? body.html : "";
    if (!html.trim() || html.length > PREVIEW_MAX_BYTES || !/<[a-z!]/i.test(html)) {
      throw new ApiError("invalid_request", "प्रीव्यू के लिए सही HTML चाहिए।");
    }

    const db = createSupabase(env);
    const rows = await db.insert<{ id: string }>("generated_files", {
      user_id: user.id,
      kind: "website",
      status: "pending",
      title: "प्रीव्यू",
      request_id: crypto.randomUUID(),
    });
    const row = rows[0];
    if (!row) throw new ApiError("internal");

    const stored = await uploadObject(env, {
      userId: user.id,
      fileId: row.id,
      mimeType: "text/html",
      bytes: textBytes(html),
    });
    await markReady(db, row.id, stored.path, "text/html", stored.sizeBytes);

    return Response.json({ id: row.id, url: `/api/app/${row.id}` });
  } catch (err) {
    return toErrorResponse(err, crypto.randomUUID());
  }
}
