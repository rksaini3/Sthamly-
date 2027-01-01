import { runNewsIngest } from "./news/ingest";
import { RSS_FEED_URLS } from "./routes/news";
// Sthamly AI Worker: entry point (Blueprint 3.0 section 3, 6, 9, 11; Blueprint 4.0 creation)
// Routes:
//   GET    /health                       uptime monitor (bina secret ke, sirf ok ya degraded)
//   POST   /api/auth/sms-hook            Supabase Send SMS hook, OTP WhatsApp par (routes/auth-hook.ts)
//   POST   /api/ai/chat                  streaming chat, logged-in user ya guest (routes/chat.ts)
//   *      /api/chat/history             conversations (routes/history.ts)
//   *      /api/user/*                   profile, usage, export, delete (routes/user.ts)
//   POST   /api/voice/session            Live session token (routes/voice.ts)
//   POST   /api/voice/session/:id/end    Live session band (routes/voice.ts)
//   POST   /api/voice/turn               push-to-talk audio -> transcript (routes/voice.ts)
//   *      /api/create                   image, slides, website, document banao aur list (routes/create.ts)
//   GET    /api/create/:id/url           signed download link (routes/create.ts)
//   DELETE /api/create/:id               apni file hatao (routes/create.ts)
//   *      /api/images                   image banao aur list (routes/images.ts)
//   GET    /api/images/:id/url           image ka signed link (routes/images.ts)
//   DELETE /api/images/:id               apni image hatao (routes/images.ts)
//   POST   /api/image-tools/remove-background  tasveer ka background hatao, PNG wapas (routes/image-tools.ts)
//   POST   /api/image-chat/edit          chat mein tasveer edit karo, naya file link (routes/image-chat.ts)
//   POST   /api/document-chat/ask        chat mein PDF par sawal ya summary (routes/document-chat.ts)
//   POST   /api/extension/ask            Chrome extension: page par sawal ya summary (routes/extension-ask.ts)
//   POST   /api/project                  project ka plan banao (routes/project.ts)
//   GET    /api/project/:id              project aur uske steps ki sthiti
//   POST   /api/project/:id/next         agla step chalao (ek call = ek step)
// CORS: sirf ALLOWED_ORIGINS wale origins. Baaki origins ko koi ACAO header nahi jaata.
// Capacitor (Android) ke origins ALLOWED_ORIGINS mein hone chahiye, jaise https://localhost.
// Scheduled: har 15 minute budget check, taaki alert traffic ke bina bhi chale.

import { budgetStatus } from "./budget";
import { loadConfig, type Config, type Env } from "./env";
import { ApiError, toErrorResponse } from "./errors";
import { handleAuthHook } from "./routes/auth-hook";
import { handleChat } from "./routes/chat";
import { handleCreate } from "./routes/create";
import { handleProject } from "./routes/project";
import { handleAppReview } from "./app-review";
import { handleHistory } from "./routes/history";
import { handleImages } from "./routes/images";
import { handleCards } from "./routes/cards";
import { handleShareStyle } from "./routes/share-style";
import { handleImageTools } from "./routes/image-tools";
import { handleImageChat } from "./routes/image-chat";
import { handleDocumentChat } from "./routes/document-chat";
import { handleExtensionAsk } from "./routes/extension-ask";
import { handleUser } from "./routes/user";
import { handleAppView } from "./app-view";
import { handleSlideView } from "./slide-view";
import { handleInsights } from "./insights";
import { handlePreview } from "./routes/preview";
import { handlePublicAgentShare } from "./routes/publicAgent";
import { handleShare } from "./share";
import { handleVoice } from "./routes/voice";
import { handleFeatures } from "./routes/features";
import { handleNotebook } from "./routes/notebook";
import { handleSchedules } from "./routes/schedules";
import { handlePush } from "./routes/push";
import { handleMcp } from "./routes/mcp";
import { handleApps } from "./routes/apps";
import { handleMarket } from "./routes/market";
import { handleExperts } from "./routes/experts";
import { handleForms } from "./routes/forms";
import { handleBilling } from "./routes/billing";
import { handleVerification, refundExpiredTickets } from "./verification";
import { handleFarmer } from "./routes/farmer";
import { handleNews } from "./routes/news";
import { handleApiKeys } from "./routes/api-keys";
import { handleOrgs } from "./routes/orgs";
import { blockedOnApiHost } from "./api-host";
import { handleContactSales } from "./routes/sales";
import { handleWhatsappWebhook, handleWhatsappAccount } from "./routes/whatsapp";
import { handleOptimizeApi } from "./routes/optimize-api";
import { handleDeviceApi } from "./routes/device-api";
import { handleForecastRuns } from "./routes/forecast-runs";
import { handleCustomTools } from "./routes/custom-tools";
import { grantYearlyMonthlyCredits } from "./yearly-credits";
import { runDueSchedules } from "./schedules";
import { createSupabase } from "./supabase";

const ALLOWED_METHODS = "GET, POST, PATCH, DELETE, OPTIONS";
// X-Guest-Id: login se pehle ke guest chat ke liye (guest.ts).
const ALLOWED_HEADERS =
  "Authorization, Content-Type, Idempotency-Key, X-Language, Content-Length, X-Guest-Id";
const EXPOSED_HEADERS = "X-Request-Id, X-Conversation-Id";
const PREFLIGHT_MAX_AGE_SECONDS = "600";

type Route =
  | "share"
  | "appView"
  | "slideView"
  | "insights"
  | "preview"
  | "publicAgentShare"
  | "billing"
  | "verification"
  | "mcp"
  | "apps"
  | "authHook"
  | "experts"
  | "forms"
  | "chat"
  | "history"
  | "user"
  | "voice"
  | "create"
  | "images"
  | "cards"
  | "shareStyle"
  | "imageTools"
  | "imageChat"
  | "documentChat"
  | "extensionAsk"
  | "project"
  | "appReview"
  | "features"
  | "notebook"
  | "schedules"
  | "push"
  | "market"
  | "farmer"
  | "news"
  | "apiKeys"
  | "orgs"
  | "contactSales"
  | "whatsapp"
  | "optimizeApi"
  | "deviceApi"
  | "forecastRuns"
  | "customTools";

// Request ke Origin ko allowed list se milata hai. Na mile to null.
function allowedOrigin(request: Request, config: Config): string | null {
  const origin = request.headers.get("Origin");
  if (origin === null) return null;
  return config.allowedOrigins.includes(origin) ? origin : null;
}

// Response mein CORS headers jodta hai. Origin allowed na ho to response waisa hi rehta hai.
function withCors(res: Response, origin: string | null): Response {
  if (origin === null) return res;
  const headers = new Headers(res.headers);
  headers.set("Access-Control-Allow-Origin", origin);
  headers.set("Access-Control-Expose-Headers", EXPOSED_HEADERS);
  headers.set("Vary", "Origin");
  return new Response(res.body, {
    status: res.status,
    statusText: res.statusText,
    headers,
  });
}

// Browser ka preflight (OPTIONS). Allowed origin ko hi 204 milta hai.
function preflight(origin: string | null): Response {
  if (origin === null) return new Response(null, { status: 403 });
  return new Response(null, {
    status: 204,
    headers: {
      "Access-Control-Allow-Origin": origin,
      "Access-Control-Allow-Methods": ALLOWED_METHODS,
      "Access-Control-Allow-Headers": ALLOWED_HEADERS,
      "Access-Control-Max-Age": PREFLIGHT_MAX_AGE_SECONDS,
      Vary: "Origin",
    },
  });
}

// Health: sirf ye batata hai ki config theek hai. Koi secret ya detail nahi.
function health(env: Env): Response {
  try {
    loadConfig(env);
    return new Response(JSON.stringify({ status: "ok" }), {
      status: 200,
      headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" },
    });
  } catch {
    console.error(JSON.stringify({ event: "health_config_invalid" }));
    return new Response(JSON.stringify({ status: "degraded" }), {
      status: 503,
      headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" },
    });
  }
}

// Cron ka kaam: budget ka haal dekhna, jisse 50/80/100% ke alert traffic ke bina bhi jaayein.
// Har step ka naam 'step' mein rakhte hain, taaki log se pata chale ki kahan fail hua.
// Error ka message ya secret kabhi log nahi hota, sirf code aur error ka type.
async function runBudgetCheck(env: Env): Promise<void> {
  let step = "config";
  try {
    const config = loadConfig(env);

    step = "supabase";
    const db = createSupabase(env);

    step = "budget";
    const status = await budgetStatus(env, db, config);

    console.info(
      JSON.stringify({
        event: "budget_cron",
        stage: status.stage,
        percent: Math.round(status.ratio * 100),
      }),
    );
  } catch (err) {
    console.error(
      JSON.stringify({
        event: "budget_cron_failed",
        step,
        code: err instanceof ApiError ? err.code : "unexpected",
        error_name: err instanceof Error ? err.name : "non_error",
      }),
    );
  }
}

// Path ke hisaab se route chunta hai.
function routeFor(pathname: string): Route | null {
  if (pathname === "/api/auth/sms-hook") return "authHook";
  if (pathname === "/api/ai/chat") return "chat";
  if (pathname === "/api/chat/history") return "history";
  if (pathname.startsWith("/api/share/")) return "share";
  if (pathname.startsWith("/api/app/")) return "appView";
  if (pathname.startsWith("/api/slide/")) return "slideView";
  if (pathname === "/api/insights") return "insights";
  if (pathname === "/api/preview") return "preview";
  if (pathname.startsWith("/api/public/agent-share/")) return "publicAgentShare";
  if (pathname.startsWith("/api/user/")) return "user";
  if (pathname.startsWith("/api/voice/")) return "voice";
  if (pathname === "/api/create" || pathname.startsWith("/api/create/")) return "create";
  if (pathname === "/api/project" || pathname.startsWith("/api/project/")) return "project";
  if (pathname === "/api/app-review" || pathname.startsWith("/api/app-review/")) return "appReview";
  if (pathname === "/api/images" || pathname.startsWith("/api/images/")) return "images";
  if (pathname === "/api/cards") return "cards";
  if (pathname === "/api/share-style") return "shareStyle";
  if (pathname.startsWith("/api/image-tools/")) return "imageTools";
  if (pathname.startsWith("/api/image-chat/")) return "imageChat";
  if (pathname.startsWith("/api/document-chat/")) return "documentChat";
  if (pathname === "/api/extension/ask") return "extensionAsk";
  if (pathname === "/api/mcp") return "mcp";
  if (
    pathname === "/api/apps" ||
    pathname === "/api/apps/connect" ||
    pathname === "/api/apps/logo" ||
    pathname === "/api/apps/connected" ||
    pathname === "/api/apps/disconnect" ||
    pathname === "/api/apps/actions/confirm" ||
    pathname === "/api/apps/actions/cancel"
  ) return "apps";
  if (pathname === "/api/features") return "features";
  if (pathname === "/api/notebook" || pathname.startsWith("/api/notebook/")) return "notebook";
  if (pathname === "/api/schedules" || pathname.startsWith("/api/schedules/")) return "schedules";
  if (pathname === "/api/push" || pathname.startsWith("/api/push/")) return "push";
  if (pathname === "/api/market/price") return "market";
  if (pathname === "/api/farmer" || pathname.startsWith("/api/farmer/")) return "farmer";
  if (pathname === "/api/news") return "news";
  if (pathname === "/api/keys" || pathname.startsWith("/api/keys/")) return "apiKeys";
  if (pathname === "/api/org" || pathname.startsWith("/api/org/")) return "orgs";
  if (pathname === "/api/contact-sales") return "contactSales";
  if (pathname.startsWith("/api/whatsapp/")) return "whatsapp";
  if (pathname.startsWith("/v1/optimize/")) return "optimizeApi";
  if (pathname === "/v1/device/readings") return "deviceApi";
  if (pathname === "/api/forecast/runs" || pathname.startsWith("/api/forecast/runs/")) return "forecastRuns";
  if (pathname === "/api/custom-tools" || pathname.startsWith("/api/custom-tools/")) return "customTools";
  if (pathname === "/api/experts" || pathname.startsWith("/api/experts/")) return "experts";
  if (pathname.startsWith("/api/forms/")) return "forms";
  if (pathname.startsWith("/api/billing/")) return "billing";
  if (pathname.startsWith("/api/verification/")) return "verification";
  return null;
}

// Durable Object class: wrangler ko ye export chahiye (binding DAILY_LIMITER).
export { DailyLimiter } from "./daily-limiter";

export default {
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    const url = new URL(request.url);

    // Health config load se pehle, taaki config galat hone par bhi uptime monitor ko jawab mile.
    if (url.pathname === "/health" && request.method === "GET") {
      return health(env);
    }

    // api.sthamly.com par sirf /v1 aur /health: baaki sab ke liye 404 (pehle hi, config se bhi pehle).
    if (blockedOnApiHost(url)) {
      return new Response(JSON.stringify({ error: { code: "not_found", message: "Endpoint nahi mila." } }), {
        status: 404,
        headers: { "content-type": "application/json; charset=utf-8" },
      });
    }

    const traceId = crypto.randomUUID();

    let config: Config;
    try {
      config = loadConfig(env);
    } catch {
      console.error(JSON.stringify({ event: "config_invalid", request_id: traceId }));
      return toErrorResponse(new ApiError("internal"), traceId);
    }

    const origin = allowedOrigin(request, config);

    if (request.method === "OPTIONS") {
      return preflight(origin);
    }

    try {
      let response: Response;

      switch (routeFor(url.pathname)) {
        case "authHook":
          response = await handleAuthHook(request, env);
          break;
        case "chat":
          response = await handleChat(request, env, ctx);
          break;
        case "history":
          response = await handleHistory(request, env);
          break;
        case "share":
          response = await handleShare(request, env);
          break;
        case "preview":
          response = await handlePreview(request, env);
          break;
        case "publicAgentShare":
          response = await handlePublicAgentShare(request, env);
          break;
        case "appView":
          response = await handleAppView(request, env);
          break;
        case "slideView":
          response = await handleSlideView(request, env);
          break;
        case "insights":
          response = await handleInsights(request, env);
          break;
        case "user":
          response = await handleUser(request, env);
          break;
        case "voice":
          response = await handleVoice(request, env, ctx);
          break;
        case "create":
          response = await handleCreate(request, env, ctx);
          break;
        case "images":
          response = await handleImages(request, env, ctx);
          break;
        case "cards":
          response = await handleCards(request, env, ctx);
          break;
        case "shareStyle":
          response = await handleShareStyle(request, env, ctx);
          break;
        case "imageTools":
          response = await handleImageTools(request, env, ctx);
          break;
        case "imageChat":
          response = await handleImageChat(request, env, ctx);
          break;
        case "documentChat":
          response = await handleDocumentChat(request, env, ctx);
          break;
        case "extensionAsk":
          response = await handleExtensionAsk(request, env, ctx);
          break;
        case "project":
          response = await handleProject(request, env, ctx);
          break;
        case "appReview":
          response = await handleAppReview(request, env);
          break;
        case "features":
          response = await handleFeatures(request, env);
          break;
        case "notebook":
          response = await handleNotebook(request, env);
          break;
        case "schedules":
          response = await handleSchedules(request, env);
          break;
        case "apps":
          response = await handleApps(request, env);
          break;
        case "mcp":
          response = await handleMcp(request, env);
          break;
        case "push":
          response = await handlePush(request, env);
          break;
        case "market":
          response = await handleMarket(request, env);
          break;
        case "farmer":
          response = await handleFarmer(request, env);
          break;
        case "news":
          response = await handleNews(request, env);
          break;
        case "apiKeys":
          response = await handleApiKeys(request, env);
          break;
        case "orgs":
          response = await handleOrgs(request, env);
          break;
        case "contactSales":
          response = await handleContactSales(request, env);
          break;
        case "whatsapp":
          response =
            new URL(request.url).pathname === "/api/whatsapp/webhook"
              ? await handleWhatsappWebhook(request, env, ctx)
              : await handleWhatsappAccount(request, env);
          break;
        case "optimizeApi":
          response = await handleOptimizeApi(request, env);
          break;
        case "deviceApi":
          response = await handleDeviceApi(request, env);
          break;
        case "forecastRuns":
          response = await handleForecastRuns(request, env);
          break;
        case "customTools":
          response = await handleCustomTools(request, env);
          break;
        case "experts":
          response = await handleExperts(request, env);
          break;
        case "forms":
          response = await handleForms(request, env);
          break;
        case "billing":
          response = await handleBilling(request, env);
          break;
        case "verification":
          response = await handleVerification(request, env);
          break;
        default:
          throw new ApiError("invalid_request", "रास्ता नहीं मिला।");
      }

      return withCors(response, origin);
    } catch (err) {
      console.error(
        JSON.stringify({
          event: "request_failed",
          code: err instanceof ApiError ? err.code : "internal",
          request_id: traceId,
        }),
      );
      return withCors(toErrorResponse(err, traceId), origin);
    }
  },

  async scheduled(_event: ScheduledController, env: Env, ctx: ExecutionContext): Promise<void> {
    ctx.waitUntil(runBudgetCheck(env));
    // Khabar RAG: har 30 min (cron har 15 min par chalta hai, isliye sirf 0 aur 30 wale minute par).
    if (new Date().getUTCMinutes() % 30 < 15) {
      ctx.waitUntil(
        runNewsIngest(env, createSupabase(env), RSS_FEED_URLS).catch((err: unknown) => {
          console.error(JSON.stringify({ event: "news_ingest_failed", name: err instanceof Error ? err.name : "unknown" }));
        }),
      );
    }
    // Expert ne 2 ghante mein jawab nahi diya: paisa wapas.
    ctx.waitUntil(
      refundExpiredTickets(env).catch((err: unknown) => {
        console.error(JSON.stringify({ event: "verification_cron_failed", name: err instanceof Error ? err.name : "unknown" }));
      }),
    );
    // Sālana plan ke mahine ke credits (idempotent: ek mahine ek baar).
    ctx.waitUntil(
      grantYearlyMonthlyCredits(env).catch((err: unknown) => {
        console.error(JSON.stringify({ event: "yearly_credit_cron_failed", name: err instanceof Error ? err.name : "unknown" }));
      }),
    );
    // Shedule: samay aa chuke sawaal ka jawab banakar chat mein save karna.
    ctx.waitUntil(
      (async () => {
        const config = loadConfig(env);
        const db = createSupabase(env);
        await runDueSchedules(env, config, db);
      })().catch((err: unknown) => {
        console.error(JSON.stringify({ event: "schedule_cron_failed", name: err instanceof Error ? err.name : "unknown" }));
      }),
    );
  },
} satisfies ExportedHandler<Env>;