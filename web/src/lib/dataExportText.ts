// Sthamly AI web: "अपना डेटा डाउनलोड करें" ki JSON ko insaan ke padhne layak .txt mein badalta hai.
// Code ya JSON ki shakal nahi dikhti. Naam, baatein, yaadein aur jaankari seedhe saaf shabdon mein.

type Dict = Record<string, unknown>;

export interface DataExportPayload {
  exported_at?: string;
  account?: Dict | null;
  profile?: Dict | null;
  subscription?: Dict | null;
  conversations?: Dict[];
  messages?: Dict[];
  memories?: Dict[];
  usage?: Dict[];
  truncated?: { conversations?: boolean; messages?: boolean };
}

const PROFILE_LABELS: Record<string, string> = {
  display_name: "नाम",
  language: "भाषा",
  lang_choice: "चुनी हुई भाषा",
  role: "भूमिका",
  onboarded: "शुरुआत पूरी हुई",
  history_enabled: "बातचीत याद रखें",
  memory_enabled: "यादें सहेजें",
  created_at: "खाता बना",
  updated_at: "आखिरी बदलाव",
};

const PLAN_LABELS: Record<string, string> = { free: "मुफ़्त", pro: "प्रो" };

function yesNo(v: unknown): string | null {
  if (v === true) return "हाँ";
  if (v === false) return "नहीं";
  return null;
}

function text(v: unknown): string {
  if (v === null || v === undefined || v === "") return "—";
  if (typeof v === "boolean") return v ? "हाँ" : "नहीं";
  if (typeof v === "number" || typeof v === "string") return String(v);
  if (Array.isArray(v)) return v.map(text).join(", ");
  return "—";
}

function dateText(v: unknown): string {
  if (typeof v !== "string") return "—";
  const d = new Date(v);
  if (Number.isNaN(d.getTime())) return v;
  return d.toLocaleString("hi-IN", { timeZone: "Asia/Kolkata", day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit" });
}

function sectionTitle(title: string): string[] {
  return ["", "==============================", title, "=============================="];
}

// AI ke jawab mein markdown ke nishan (###, **, `, ```, lists) saaf karta hai, taaki file mein code jaisa na dikhe.
export function plainText(v: unknown): string {
  const raw = text(v);
  if (raw === "—") return raw;
  return raw
    .replace(/```[a-zA-Z]*\n?/g, "")
    .replace(/`([^`]*)`/g, "$1")
    .replace(/^\s{0,3}#{1,6}\s+/gm, "")
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/__([^_]+)__/g, "$1")
    .replace(/(^|\s)\*([^*\n]+)\*/g, "$1$2")
    .replace(/\[([^\]]+)\]\((https?:[^)\s]+)\)/g, "$1 ($2)")
    .replace(/^\s*[*-]\s+/gm, "• ")
    .replace(/^\s*>\s?/gm, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export function dataExportToText(data: DataExportPayload): string {
  const lines: string[] = ["Sthamly – आपका डेटा", ""];
  lines.push(`डेटा निकाला गया: ${dateText(data.exported_at)}`);

  lines.push(...sectionTitle("खाता"));
  lines.push(`ईमेल: ${text(data.account?.email)}`);

  lines.push(...sectionTitle("प्रोफ़ाइल"));
  const profile = data.profile ?? {};
  for (const [key, label] of Object.entries(PROFILE_LABELS)) {
    if (!(key in profile)) continue;
    const raw = profile[key];
    const shown = yesNo(raw) ?? (key.endsWith("_at") ? dateText(raw) : text(raw));
    lines.push(`${label}: ${shown}`);
  }

  lines.push(...sectionTitle("सदस्यता"));
  const sub = data.subscription;
  if (!sub) {
    lines.push("मुफ़्त योजना");
  } else {
    const plan = typeof sub.plan === "string" ? (PLAN_LABELS[sub.plan] ?? sub.plan) : "—";
    lines.push(`योजना: ${plan}`);
    lines.push(`स्थिति: ${text(sub.status)}`);
    lines.push(`अगली तारीख तक: ${dateText(sub.current_period_end)}`);
  }

  lines.push(...sectionTitle("सहेजी गई यादें"));
  const memories = data.memories ?? [];
  if (memories.length === 0) lines.push("कोई याद नहीं सहेजी गई।");
  memories.forEach((m, i) => {
    lines.push(`${i + 1}. ${plainText(m.content)}  (${dateText(m.created_at)})`);
  });

  lines.push(...sectionTitle("बातचीत की सूची"));
  const conversations = data.conversations ?? [];
  if (conversations.length === 0) lines.push("कोई बातचीत नहीं।");
  conversations.forEach((c, i) => {
    const title = typeof c.title === "string" && c.title.trim() ? c.title.trim() : "बिना शीर्षक";
    lines.push(`${i + 1}. ${title}  (${dateText(c.created_at)})`);
  });

  lines.push(...sectionTitle("सारे संदेश (समय के क्रम में)"));
  const messages = data.messages ?? [];
  if (messages.length === 0) lines.push("कोई संदेश नहीं।");
  for (const m of messages) {
    const who = m.role === "user" ? "आप" : "Sthamly";
    lines.push("");
    lines.push(`${who} · ${dateText(m.created_at)}:`);
    lines.push(plainText(m.content));
  }

  const usage = data.usage ?? [];
  lines.push(...sectionTitle("उपयोग"));
  lines.push(`कुल उपयोग के रिकॉर्ड: ${usage.length}`);

  if (data.truncated?.conversations || data.truncated?.messages) {
    lines.push("", "नोट: बहुत ज़्यादा डेटा होने से कुछ बातचीत इस फ़ाइल में पूरी नहीं आ पाई।");
  }

  lines.push("");
  return lines.join("\n");
}
