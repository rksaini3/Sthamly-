// Sthamly AI Worker — banaye hue presentation (slides) ka public view.
// GET /api/slide/<file_id> (bina login). File ka id hi link hai (UUID).
// Supabase ka signed link browser mein plain text ki tarah khulta tha, isliye slides yahin se sahi
// Content-Type (text/html; charset=utf-8) ke saath dete hain, jaise websites ke liye /api/app/<id>.

import { createSupabase } from "./supabase";
import { signedDownloadUrl } from "./storage";
import { ApiError, toErrorResponse } from "./errors";
import type { Env } from "./env";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const SLIDE_MAX_BYTES = 5_000_000;

// Slides mein script nahi hota: sirf inline style aur data: images. Network, form aur bahar ka kuch nahi।
export const SLIDE_VIEW_CSP = [
  "default-src 'none'",
  "style-src 'unsafe-inline'",
  "img-src data: blob:",
  "font-src data:",
  "base-uri 'none'",
  "form-action 'none'",
].join("; ");

interface SlideRow {
  id: string;
  kind: string;
  storage_path: string | null;
  status: string;
}

export async function handleSlideView(request: Request, env: Env): Promise<Response> {
  try {
    if (request.method !== "GET") throw new ApiError("invalid_request", "रास्ता नहीं मिला।");
    const { pathname } = new URL(request.url);
    const id = pathname.slice("/api/slide/".length);
    if (!UUID_RE.test(id)) throw new ApiError("invalid_request", "रास्ता नहीं मिला।");

    const db = createSupabase(env);
    const rows = await db.select<SlideRow>(
      "generated_files",
      `id=eq.${id}&kind=eq.slides&status=eq.ready&deleted_at=is.null&select=id,kind,storage_path,status`,
    );
    const row = rows[0];
    if (!row || !row.storage_path) throw new ApiError("invalid_request", "रास्ता नहीं मिला।");

    const signed = await signedDownloadUrl(env, row.storage_path);
    const res = await fetch(signed);
    if (!res.ok) throw new ApiError("internal");
    const declared = Number(res.headers.get("content-length") ?? "0");
    if (declared > SLIDE_MAX_BYTES) throw new ApiError("internal");
    const text = await res.text();
    if (text.length > SLIDE_MAX_BYTES) throw new ApiError("internal");

    return new Response(text, {
      status: 200,
      headers: {
        "Content-Type": "text/html; charset=utf-8",
        "Content-Security-Policy": SLIDE_VIEW_CSP,
        "X-Content-Type-Options": "nosniff",
        "Referrer-Policy": "no-referrer",
        "Cache-Control": "public, max-age=300",
      },
    });
  } catch (err) {
    return toErrorResponse(err, crypto.randomUUID());
  }
}
