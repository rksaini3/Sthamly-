// Sthamly worker: MCP ke COMPOSIO_MANAGE_CONNECTIONS (action "add") ka nateeja padhna.
// Link milta hai to connect; warna setup link (user ko apna developer app banana hota hai).

export type ConnectOutcome =
  | { kind: "link"; url: string }
  | { kind: "setup"; url: string | null; message: string }
  | { kind: "error"; message: string };

// MCP content (text JSON) se object nikalna.
export function parseMcpData(content: unknown): unknown {
  if (!Array.isArray(content)) return null;
  for (const c of content) {
    if (typeof c !== "object" || c === null) continue;
    const text = (c as { text?: unknown }).text;
    if (typeof text !== "string") continue;
    try {
      return JSON.parse(text);
    } catch {
      continue;
    }
  }
  return null;
}

const URL_RE = /https:\/\/[^\s)"\]]+/;

export function parseConnectResult(slug: string, content: unknown): ConnectOutcome {
  const data = parseMcpData(content) as { data?: { results?: Record<string, unknown> } } | null;
  const entry = data?.data?.results?.[slug] as
    | { redirect_url?: unknown; error_message?: unknown; instruction?: unknown }
    | undefined;
  if (!entry) return { kind: "error", message: "इस app का connect अभी नहीं हो पाया। फिर कोशिश करें।" };

  if (typeof entry.redirect_url === "string" && entry.redirect_url.startsWith("https://")) {
    return { kind: "link", url: entry.redirect_url };
  }
  if (typeof entry.error_message === "string") {
    const url = entry.error_message.match(URL_RE)?.[0] ?? null;
    return {
      kind: "setup",
      url,
      message: "इस app को जोड़ने से पहले इसका अपना सेटअप करना होगा। नीचे दिए लिंक पर सेटअप पूरा करके फिर से जोड़ें।",
    };
  }
  return { kind: "error", message: "इस app का connect अभी नहीं हो पाया। फिर कोशिश करें।" };
}
