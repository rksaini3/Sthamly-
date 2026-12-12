// Sthamly AI Worker — banaye hue website/app ka public preview.
// GET /api/app/<file_id> (bina login). File ka id hi link hai (UUID, andaaza lagana mushkil).
// Jawab sirf tab jab file ready, kind=website, aur delete nahi hui. HTML sandbox mein chalta hai:
// script chal sakti hai, par network, cookies, aur hamare app ka data nahi milta.

import { createSupabase } from "./supabase";
import { signedDownloadUrl } from "./storage";
import { ApiError, toErrorResponse } from "./errors";
import type { Env } from "./env";
import { NAV_SHIM } from "./creators";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const APP_VIEW_MAX_BYTES = 1_000_000;

// Sandbox CSP: script chale, par koi network (connect), form, ya bahar ka resource nahi.
// Sirf pakki CDN (Tailwind, cdnjs, jsDelivr, unpkg) se script/style, aur Google Fonts se font.
export const APP_VIEW_CSP = [
  "sandbox allow-scripts",
  "default-src 'none'",
  "script-src 'unsafe-inline' https://cdn.tailwindcss.com https://cdnjs.cloudflare.com https://cdn.jsdelivr.net https://unpkg.com",
  "style-src 'unsafe-inline' https://fonts.googleapis.com",
  "img-src data: blob:",
  "font-src data: https://fonts.gstatic.com",
  "media-src data: blob:",
  "connect-src 'none'",
  "form-action 'none'",
  "base-uri 'none'",
].join("; ");

interface AppRow {
  id: string;
  kind: string;
  storage_path: string | null;
  status: string;
}

// A4 print ke liye chhota CSS aur load par print dialog. Stored HTML mein sirf yahi jodte hain.
const PRINT_HELPER =
  "<style>@page{size:A4;margin:12mm}@media print{body{-webkit-print-color-adjust:exact;print-color-adjust:exact}}</style>" +
  "<script>addEventListener('load',function(){setTimeout(function(){window.print()},600)})</script>";

export function withPrintHelper(html: string): string {
  const idx = html.toLowerCase().lastIndexOf("</body>");
  return idx === -1 ? html + PRINT_HELPER : html.slice(0, idx) + PRINT_HELPER + html.slice(idx);
}

// Purani saved website mein bhi links chalein: shim pehle se na ho to jodte hain (ek hi baar).
export function withNavShim(html: string): string {
  if (html.includes(NAV_SHIM)) return html;
  const idx = html.toLowerCase().lastIndexOf("</body>");
  return idx === -1 ? html + NAV_SHIM : html.slice(0, idx) + NAV_SHIM + html.slice(idx);
}

export async function handleAppView(request: Request, env: Env): Promise<Response> {
  try {
    if (request.method !== "GET") throw new ApiError("invalid_request", "रास्ता नहीं मिला।");
    const { pathname } = new URL(request.url);
    const id = pathname.slice("/api/app/".length);
    if (!UUID_RE.test(id)) throw new ApiError("invalid_request", "रास्ता नहीं मिला।");

    const db = createSupabase(env);
    const rows = await db.select<AppRow>(
      "generated_files",
      `id=eq.${id}&kind=eq.website&status=eq.ready&deleted_at=is.null&select=id,kind,storage_path,status`,
    );
    const row = rows[0];
    if (!row || !row.storage_path) throw new ApiError("invalid_request", "रास्ता नहीं मिला।");

    const signed = await signedDownloadUrl(env, row.storage_path);
    const res = await fetch(signed);
    if (!res.ok) throw new ApiError("internal");
    let text = await res.text();
    if (text.length > APP_VIEW_MAX_BYTES) throw new ApiError("internal");
    // ?print=1: page khulte hi print dialog (browser mein "PDF mein save"). Sirf is flag par.
    text = withNavShim(text);
    if (new URL(request.url).searchParams.get("print") === "1") text = withPrintHelper(text);

    return new Response(text, {
      status: 200,
      headers: {
        "Content-Type": "text/html; charset=utf-8",
        "Content-Security-Policy": APP_VIEW_CSP,
        "X-Content-Type-Options": "nosniff",
        "Referrer-Policy": "no-referrer",
        // Web app is HTML ko code ke roop mein laati hai (download ke liye). Page public hai (UUID se), to ye safe hai.
        "Access-Control-Allow-Origin": "*",
        "Cache-Control": "public, max-age=300",
      },
    });
  } catch (err) {
    return toErrorResponse(err, crypto.randomUUID());
  }
}
