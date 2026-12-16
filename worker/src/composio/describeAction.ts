// Likhne wale kaam (calendar event, email, etc.) ka chhota, padhne layak saar user ko confirm card mein dikhane ke liye.
// Raw JSON user ko nahi dikhta. Jo field pehchana nahi, use chhod dete hain.

const TOOL_LABELS: Record<string, string> = {
  GOOGLECALENDAR_CREATE_EVENT: "Google Calendar में नया इवेंट बनाएँ",
  GOOGLECALENDAR_UPDATE_EVENT: "Google Calendar का इवेंट बदलें",
  GOOGLECALENDAR_DELETE_EVENT: "Google Calendar से इवेंट हटाएँ",
  GMAIL_SEND_EMAIL: "ईमेल भेजें",
  GMAIL_CREATE_EMAIL_DRAFT: "ईमेल ड्राफ्ट बनाएँ",
  GOOGLEDRIVE_CREATE_FILE: "Google Drive में फ़ाइल बनाएँ",
  GOOGLEDOCS_CREATE_DOCUMENT: "Google Doc बनाएँ",
  GOOGLESHEETS_BATCH_UPDATE: "Google Sheet बदलें",
};

const FIELD_LABELS: Record<string, string> = {
  summary: "शीर्षक",
  title: "शीर्षक",
  start_date: "शुरू",
  start_datetime: "शुरू",
  end_date: "समाप्त",
  end_datetime: "समाप्त",
  to: "किसको",
  subject: "विषय",
  location: "जगह",
  attendees: "लोग",
  name: "नाम",
};

// Body, description jaise lambe text ko yahan nahi dikhate (wo card mein alag se dikhta hai).
const SKIP_FIELDS = new Set(["body", "description", "html_body", "content"]);

export interface ActionSummary {
  title: string;
  lines: string[];
}

function toolItems(args: Record<string, unknown>): { slug: string; arguments: Record<string, unknown> }[] {
  const raw = args.tools;
  let list: unknown = raw;
  if (typeof raw === "string") {
    try {
      list = JSON.parse(raw);
    } catch {
      return [];
    }
  }
  if (!Array.isArray(list)) return [];
  return list.flatMap((item) => {
    if (!item || typeof item !== "object") return [];
    const rec = item as Record<string, unknown>;
    const slug = typeof rec.tool_slug === "string" ? rec.tool_slug : "";
    const inner = rec.arguments && typeof rec.arguments === "object" ? (rec.arguments as Record<string, unknown>) : {};
    return slug ? [{ slug, arguments: inner }] : [];
  });
}

function formatValue(value: unknown): string | null {
  if (typeof value === "string") return value.trim() || null;
  if (typeof value === "number" || typeof value === "boolean") return String(value);
  if (Array.isArray(value)) {
    const parts = value.map((v) => (typeof v === "string" ? v : (v && typeof v === "object" && "email" in v ? String((v as { email: unknown }).email) : ""))).filter(Boolean);
    return parts.length ? parts.join(", ") : null;
  }
  return null;
}

export function describeAction(args: Record<string, unknown>): ActionSummary {
  const items = toolItems(args);
  if (items.length === 0) return { title: "इस काम की पुष्टि करें", lines: [] };

  const first = items[0]!;
  const title = TOOL_LABELS[first.slug] ?? first.slug.replace(/_/g, " ").toLowerCase();
  const lines: string[] = [];
  for (const item of items) {
    if (items.length > 1) lines.push(TOOL_LABELS[item.slug] ?? item.slug.replace(/_/g, " ").toLowerCase());
    for (const [key, label] of Object.entries(FIELD_LABELS)) {
      if (SKIP_FIELDS.has(key)) continue;
      const value = formatValue(item.arguments[key]);
      if (value) lines.push(`${label}: ${value}`);
    }
  }
  return { title, lines: [...new Set(lines)].slice(0, 8) };
}
