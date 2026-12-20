// Likhne wale kaam (calendar event, email, etc.) ka chhota, padhne layak saar user ko confirm card mein dikhane ke liye.
// Raw JSON user ko nahi dikhta. Jo field pehchana nahi, use chhod dete hain.

export type Lang = "hi" | "en";

// User ke message ki script se bhasha: Devanagari ho to Hindi, warna English.
export function detectLang(message: string): Lang {
  return /[\u0900-\u097F]/.test(message) ? "hi" : "en";
}

const TOOL_LABELS_EN: Record<string, string> = {
  GOOGLECALENDAR_CREATE_EVENT: "Create a Google Calendar event",
  GOOGLECALENDAR_QUICK_ADD: "Add a Google Calendar event",
  GOOGLECALENDAR_UPDATE_EVENT: "Update a Google Calendar event",
  GOOGLECALENDAR_DELETE_EVENT: "Delete a Google Calendar event",
  GMAIL_SEND_EMAIL: "Send email",
  GMAIL_CREATE_EMAIL_DRAFT: "Create email draft",
  GOOGLEDRIVE_CREATE_FILE: "Create a Google Drive file",
  GOOGLEDOCS_CREATE_DOCUMENT: "Create a Google Doc",
  GOOGLESHEETS_BATCH_UPDATE: "Update a Google Sheet",
};

const FIELD_LABELS_EN: Record<string, string> = {
  summary: "Title",
  title: "Title",
  start_date: "Start",
  start_datetime: "Start",
  end_date: "End",
  end_datetime: "End",
  to: "To",
  subject: "Subject",
  location: "Location",
  attendees: "People",
  name: "Name",
  text: "Details",
  calendar_id: "Calendar",
};

const TOOL_LABELS: Record<string, string> = {
  GOOGLECALENDAR_QUICK_ADD: "Google Calendar में नया इवेंट जोड़ें",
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
  text: "विवरण",
  calendar_id: "कैलेंडर",
};

// Body, description jaise lambe text ko yahan nahi dikhate (wo card mein alag se dikhta hai).
const SKIP_FIELDS = new Set(["body", "description", "html_body", "content"]);

export interface ActionSummary {
  title: string;
  lines: string[];
}

export function toolItems(args: Record<string, unknown>): { slug: string; arguments: Record<string, unknown> }[] {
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

export function describeAction(args: Record<string, unknown>, lang: Lang = "hi"): ActionSummary {
  return describeItems(toolItems(args), lang);
}

// Seedha tool (jaise GOOGLECALENDAR_QUICK_ADD) ke liye: uske arguments hi ek item hain.
export function describeToolAction(slug: string, args: Record<string, unknown>, lang: Lang = "hi"): ActionSummary {
  return describeItems([{ slug, arguments: args }], lang);
}

function describeItems(items: { slug: string; arguments: Record<string, unknown> }[], lang: Lang): ActionSummary {
  const labels = lang === "en" ? TOOL_LABELS_EN : TOOL_LABELS;
  const fields = lang === "en" ? FIELD_LABELS_EN : FIELD_LABELS;
  if (items.length === 0) return { title: lang === "en" ? "Confirm this action" : "इस काम की पुष्टि करें", lines: [] };

  const first = items[0]!;
  const title = labels[first.slug] ?? first.slug.replace(/_/g, " ").toLowerCase();
  const lines: string[] = [];
  for (const item of items) {
    if (items.length > 1) lines.push(labels[item.slug] ?? item.slug.replace(/_/g, " ").toLowerCase());
    for (const [key, label] of Object.entries(fields)) {
      if (SKIP_FIELDS.has(key)) continue;
      const value = formatValue(item.arguments[key]);
      if (value) lines.push(`${label}: ${value}`);
    }
  }
  return { title, lines: [...new Set(lines)].slice(0, 8) };
}

// Model kabhi-kabhi khaali list ko string "[]" bhej deta hai, jisse Google Calendar ka call fail hota hai.
// Confirm se pehle arguments saaf karte hain: string ki jagah asli list, khaali list hata do.
function cleanList(value: unknown): unknown {
  let list: unknown = value;
  if (typeof value === "string") {
    try {
      list = JSON.parse(value);
    } catch {
      return undefined;
    }
  }
  if (!Array.isArray(list)) return undefined;
  const items = list.filter((x) => (typeof x === "string" ? x.trim().length > 0 : x !== null && typeof x === "object"));
  return items.length > 0 ? items : undefined;
}

function cleanToolArgs(inner: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = { ...inner };
  for (const key of Object.keys(out)) {
    if (out[key] === "" || out[key] === null) delete out[key];
  }
  if ("attendees" in out) {
    const cleaned = cleanList(out.attendees);
    if (cleaned === undefined) delete out.attendees;
    else out.attendees = cleaned;
  }
  return out;
}

// Confirm card aur execute, dono ke liye ek hi saaf arguments.
export function normalizeWriteArgs(args: Record<string, unknown>): Record<string, unknown> {
  const raw = args.tools;
  let list: unknown = raw;
  if (typeof raw === "string") {
    try {
      list = JSON.parse(raw);
    } catch {
      return args;
    }
  }
  if (!Array.isArray(list)) return args;
  const fixed = list.map((item) => {
    if (!item || typeof item !== "object") return item;
    const rec = item as Record<string, unknown>;
    const inner = rec.arguments && typeof rec.arguments === "object" ? (rec.arguments as Record<string, unknown>) : {};
    return { ...rec, arguments: cleanToolArgs(inner) };
  });
  return { ...args, tools: typeof raw === "string" ? JSON.stringify(fixed) : fixed };
}
