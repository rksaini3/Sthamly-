import { useEffect, useState } from "react";
import QRCode from "qrcode";
import "./CustomAgentModal.css";
import {
  addAgentFile,
  createLiveShareApi,
  getAgentAnalyticsApi,
  getLiveShareApi,
  revokeLiveShareApi,
  type AgentAnalyticsInfo,
  type LiveAccessMode,
  type LiveShareInfo,
  createCustomAgentApi,
  deleteAgentFile,
  deleteCustomAgentApi,
  listAgentFiles,
  shareCustomAgentApi,
  updateCustomAgentApi,
  type AgentFile,
  type AgentTools,
  type CustomAgentItem,
} from "../api/client";
import { listConnectedApps } from "../api/apps";
import { readPrefs, writePrefs } from "../lib/prefs";
import { extractPdfText } from "../lib/pdfText";

type Lang = "hi" | "en";
type Props = {
  lang: Lang;
  // Diye jaane par seedha edit mode khulta hai (bana hua agent).
  agent?: CustomAgentItem;
  getToken: () => Promise<string | null>;
  onClose: () => void;
  onSaved: (agent: CustomAgentItem) => void;
  onDeleted?: (id: string) => void;
};

const NAME_MAX = 60;
const INSTRUCTIONS_MAX = 2000;
const TOOL_LABELS: Record<keyof AgentTools, { hi: string; en: string }> = {
  web_search: { hi: "वेब खोज", en: "Web search" },
  citations: { hi: "स्रोत (उद्धरण)", en: "Citations" },
  style_check: { hi: "शैली और लहजा जाँच", en: "Style and tone check" },
  code_format: { hi: "कोड फ़ॉर्मेटिंग", en: "Code formatting" },
};

// ऐप के नाम: असली नाम जैसे लिखे जाते हैं, दोनों भाषाओं में एक जैसे।
const APP_LABELS: Record<string, string> = {
  gmail: "Gmail",
  googlecalendar: "Google Calendar",
  googlesheets: "Google Sheets",
  github: "GitHub",
  supabase: "Supabase",
  vercel: "Vercel",
  slack: "Slack",
};

function appLabel(slug: string): string {
  return APP_LABELS[slug] ?? slug;
}

type AgentLang = "auto" | "hi" | "hinglish" | "en";

// Step 1: sirf naam. Step 2: server ka bhara setup (instructions, tools, bhasha, starter prompts), sab badla ja sakta hai.
// Is agent ki apni fileen. Upload ka text server chunks mein todta hai; chat mein sirf sawal se milte hisse jaate hain.
function AgentFiles({ agentId, getToken, en }: { agentId: string; getToken: () => Promise<string | null>; en: boolean }) {
  const [files, setFiles] = useState<AgentFile[]>([]);
  const [note, setNote] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let alive = true;
    void (async () => {
      try {
        const token = await getToken();
        if (!token) return;
        const res = await listAgentFiles(token, agentId);
        if (alive) setFiles(res.files);
      } catch {
        // list na aaye to khali dikhega.
      }
    })();
    return () => {
      alive = false;
    };
  }, [agentId, getToken]);

  async function onPick(file: File): Promise<void> {
    setBusy(true);
    setError(null);
    setNote(en ? "Reading file…" : "फ़ाइल पढ़ी जा रही है…");
    try {
      const token = await getToken();
      if (!token) throw new Error(en ? "Please log in first." : "पहले लॉग-इन करें।");
      let text: string;
      if (/\.pdf$/i.test(file.name) || file.type === "application/pdf") {
        const result = await extractPdfText(file);
        if (result.scanned) {
          throw new Error(en ? "This is a scanned PDF. Upload a text PDF, TXT or MD file." : "यह स्कैन की गई PDF है; अभी text वाली PDF, TXT या MD फ़ाइल अपलोड करें।");
        }
        text = result.text;
      } else {
        text = await file.text();
      }
      await addAgentFile(token, agentId, file.name, text);
      const res = await listAgentFiles(token, agentId);
      setFiles(res.files);
      setNote(en ? `"${file.name}" added.` : `"${file.name}" जुड़ गई।`);
    } catch (err) {
      setNote(null);
      setError(err instanceof Error ? err.message : en ? "Something went wrong." : "कुछ गड़बड़ हो गई।");
    } finally {
      setBusy(false);
    }
  }

  async function onDelete(fileId: string): Promise<void> {
    if (!window.confirm(en ? "Remove this file from the agent?" : "यह फ़ाइल इस एजेंट से हटाएँ?")) return;
    setBusy(true);
    setError(null);
    try {
      const token = await getToken();
      if (!token) throw new Error(en ? "Please log in first." : "पहले लॉग-इन करें।");
      await deleteAgentFile(token, agentId, fileId);
      const res = await listAgentFiles(token, agentId);
      setFiles(res.files);
    } catch (err) {
      setError(err instanceof Error ? err.message : en ? "Something went wrong." : "कुछ गड़बड़ हो गई।");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="custom-agent-field">
      <span>{en ? "Agent files" : "एजेंट की फ़ाइलें"}</span>
      <p className="custom-agent-hint">
        {en
          ? "PDF, TXT or MD. Only the parts that match a question are sent to the AI."
          : "PDF, TXT या MD फ़ाइलें। सवाल से मिलते हिस्से ही AI को जाते हैं।"}
      </p>
      <label className={`custom-agent-drop${busy ? " is-busy" : ""}`}>
        <input
          type="file"
          className="custom-agent-file-input"
          accept=".pdf,.txt,.md,application/pdf,text/plain,text/markdown"
          disabled={busy}
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = "";
            if (file) void onPick(file);
          }}
        />
        <span className="custom-agent-drop-icon" aria-hidden="true">+</span>
        <span className="custom-agent-drop-title">
          {busy ? (en ? "Uploading…" : "फ़ाइल जुड़ रही है…") : en ? "Tap to choose a PDF, TXT or MD" : "PDF, TXT या MD चुनने के लिए दबाएँ"}
        </span>
      </label>
      {note ? <p className="custom-agent-hint" role="status">{note}</p> : null}
      {error ? <p className="custom-agent-hint" role="alert">{error}</p> : null}
      {files.length > 0 ? (
        <ul className="custom-agent-files">
          {files.map((f) => (
            <li key={f.id} className="custom-agent-file">
              <span className="custom-agent-file-icon" aria-hidden="true">📄</span>
              <span className="custom-agent-file-meta">
                <span className="custom-agent-file-name">{f.name}</span>
                <span className="custom-agent-hint">
                  {f.chunk_count} {en ? "parts" : "हिस्से"}
                </span>
              </span>
              <button
                type="button"
                className="custom-agent-file-remove"
                disabled={busy}
                aria-label={en ? `Remove ${f.name}` : `${f.name} हटाएँ`}
                onClick={() => void onDelete(f.id)}
              >
                {en ? "Remove" : "हटाएँ"}
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}

export function CustomAgentModal({ lang, agent: initialAgent, getToken, onClose, onSaved, onDeleted }: Props) {
  const en = lang === "en";
  const [name, setName] = useState(initialAgent?.name ?? "");
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [shareUrl, setShareUrl] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  // Live link (owner ka agent, files owner ke paas). null = koi chalu live link nahi.
  const [live, setLive] = useState<LiveShareInfo | null>(null);
  // Live link ki pahunch: sab, password se, ya band (naye log nahi).
  const [liveAccess, setLiveAccess] = useState<LiveAccessMode>("public");
  const [livePassword, setLivePassword] = useState("");
  // Owner ke liye agent ki analytics (chats, alag log, trend, recent titles).
  const [analytics, setAnalytics] = useState<AgentAnalyticsInfo | null>(null);
  // Live link ka QR (data URL). Link badle to dobara banta hai.
  const [liveQr, setLiveQr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  // Share aur live link ke apne alag flag: inke chalne par Save wale buttons nahi rukte.
  const [shareBusy, setShareBusy] = useState(false);
  const [liveBusy, setLiveBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Edit wala hissa default mein band rehta hai. Sirf khola jaane par dikhta hai.
  const [editOpen, setEditOpen] = useState(false);
  const agent = initialAgent ?? null;
  const [instructions, setInstructions] = useState(initialAgent?.instructions ?? "");
  const [tools, setTools] = useState<AgentTools>(
    initialAgent?.tools ?? { web_search: false, citations: false, style_check: false, code_format: false },
  );
  const [language, setLanguage] = useState<AgentLang>(initialAgent?.language ?? "auto");
  // Agent ke chune apps. Sirf wahi apps dikhte hain jo user ne (Apps page par) juda rakhe hain.
  const [apps, setApps] = useState<string[]>(initialAgent?.apps ?? []);
  const [connectedApps, setConnectedApps] = useState<string[] | null>(null);
  // Home ki khabren on/off (poore app ke liye, turant save).
  const [showNews, setShowNews] = useState(() => readPrefs().showNews);

  useEffect(() => {
    let alive = true;
    void (async () => {
      try {
        const token = await getToken();
        if (!token) return;
        const res = await listConnectedApps(token);
        if (alive) setConnectedApps(res.toolkits);
      } catch {
        if (alive) setConnectedApps([]);
      }
    })();
    return () => {
      alive = false;
    };
  }, [getToken]);
  const [starters, setStarters] = useState<string[]>([
    initialAgent?.starters[0] ?? "",
    initialAgent?.starters[1] ?? "",
    initialAgent?.starters[2] ?? "",
  ]);

  // Live link ka QR: scan karne wala isi agent se chat karega.
  useEffect(() => {
    if (!live) {
      setLiveQr(null);
      return;
    }
    let alive = true;
    const link = `${window.location.origin}${live.url}`;
    QRCode.toDataURL(link, { width: 240, margin: 2, color: { dark: "#000000", light: "#ffffff" } })
      .then((url) => {
        if (alive) setLiveQr(url);
      })
      .catch(() => {
        if (alive) setLiveQr(null);
      });
    return () => {
      alive = false;
    };
  }, [live]);

  // Apna agent ho to chalu live link pehle se dikhao.
  useEffect(() => {
    if (!agent || agent.shared) return;
    let alive = true;
    void (async () => {
      try {
        const token = await getToken();
        if (!token) return;
        const res = await getLiveShareApi(token, agent.id);
        if (alive) setLive(res.share);
      } catch {
        // link ki jaankari na mile to box khaali dikhega
      }
    })();
    return () => {
      alive = false;
    };
  }, [agent?.id, agent?.shared, getToken]);

  // Kisi bhi link ko clipboard par copy karta hai. Copy na ho to link ka box chuna jaata hai, user khud copy kar le.
  const [copiedUrl, setCopiedUrl] = useState<string | null>(null);
  async function copyLink(url: string, input: HTMLInputElement | null) {
    try {
      await navigator.clipboard.writeText(url);
      setCopiedUrl(url);
    } catch {
      input?.select();
    }
  }

  // Live link banata hai: dost is agent se chat karenge, files aapke paas rahengi.
  async function makeLive() {
    if (!agent) return;
    await runIsolated(liveBusy, setLiveBusy, async (token) => {
      await createLiveShareApi(token, agent.id, {
        access: liveAccess,
        password: liveAccess === "password" ? livePassword : undefined,
      });
      const res = await getLiveShareApi(token, agent.id);
      setLive(res.share);
      if (res.share) setLiveAccess(res.share.access);
      setLivePassword("");
    });
  }

  // Apne agent ki analytics. Dost ka agent ho to nahi dikhti.
  useEffect(() => {
    if (!agent || agent.shared) return;
    let alive = true;
    void (async () => {
      try {
        const token = await getToken();
        if (!token) return;
        const res = await getAgentAnalyticsApi(token, agent.id);
        if (alive) setAnalytics(res);
      } catch {
        if (alive) setAnalytics(null);
      }
    })();
    return () => {
      alive = false;
    };
  }, [agent?.id, agent?.shared, getToken]);

  // Live link band: us agent ka sabka access turant band.
  async function stopLive() {
    if (!agent) return;
    await runIsolated(liveBusy, setLiveBusy, async (token) => {
      await revokeLiveShareApi(token, agent.id);
      setLive(null);
    });
  }

  // Saved agent ka link banata hai (snapshot: naam, nirdesh, bhasha, tools, starters; apps nahi).
  async function share() {
    if (!agent) return;
    await runIsolated(shareBusy, setShareBusy, async (token) => {
      const res = await shareCustomAgentApi(token, agent.id);
      const url = `${window.location.origin}${res.url}`;
      // Phone ka share menu (WhatsApp, Instagram, Gmail, Telegram... jo bhi app ho) seedha khulta hai.
      if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
        try {
          await navigator.share({
            title: agent.name,
            text: en ? `${agent.name} agent on Sthamly` : `${agent.name} एजेंट, Sthamly पर`,
            url,
          });
          setShareUrl(null);
          return;
        } catch (err) {
          // User ne share band kiya to kuch nahi karna. Baaki galti par neeche wala fallback chalega.
          if (err instanceof DOMException && err.name === "AbortError") return;
        }
      }
      // Share menu na ho (desktop browser) to link copy karke dikhate hain.
      setShareUrl(url);
      setCopied(false);
      try {
        await navigator.clipboard.writeText(url);
        setCopied(true);
      } catch {
        // copy na ho to link neeche dikhta hi hai
      }
    });
  }

  // Alag flag wala runner (share / live link ke liye). Flag ko caller set karta hai.
  async function runIsolated(flag: boolean, setFlag: (v: boolean) => void, fn: (token: string) => Promise<void>) {
    if (flag) return;
    setFlag(true);
    setError(null);
    try {
      const token = await getToken();
      if (!token) {
        setError(en ? "Please log in first." : "पहले लॉगिन करें।");
        return;
      }
      await fn(token);
    } catch (err) {
      setError(err instanceof Error && err.message ? err.message : en ? "Could not save the agent." : "एजेंट सेव नहीं हो पाया।");
    } finally {
      setFlag(false);
    }
  }

  async function run(fn: (token: string) => Promise<void>) {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      const token = await getToken();
      if (!token) {
        setError(en ? "Please log in first." : "पहले लॉगिन करें।");
        return;
      }
      await fn(token);
    } catch (err) {
      setError(err instanceof Error && err.message ? err.message : en ? "Could not save the agent." : "एजेंट सेव नहीं हो पाया।");
    } finally {
      setBusy(false);
    }
  }

  // Ek click: naam bhejte hi server poora setup (instructions, tools, starter prompts) bharta hai aur agent ready hota hai.
  const create = () =>
    run(async (token) => {
      const { agent: created } = await createCustomAgentApi(token, name.trim());
      onSaved(created);
    });

  const save = () =>
    run(async (token) => {
      if (!agent) return;
      const { agent: saved } = await updateCustomAgentApi(token, agent.id, {
        name: name.trim(),
        instructions,
        tools,
        language,
        starters: starters.map((s) => s.trim()).filter((s) => s.length > 0),
        apps,
      });
      onSaved(saved);
      onClose();
    });

  return (
    <div className="custom-agent-backdrop" role="dialog" aria-modal="true" aria-labelledby="custom-agent-title">
      <div className="custom-agent-sheet">
        <h2 id="custom-agent-title">
          {agent ? (en ? "Edit agent" : "एजेंट बदलें") : en ? "Create my agent" : "मेरा एजेंट बनाएँ"}
        </h2>

        <label className="custom-agent-field">
          <span>{en ? "Agent name" : "एजेंट का नाम"}</span>
          <input
            value={name}
            maxLength={NAME_MAX}
            onChange={(e) => setName(e.target.value)}
            placeholder={en ? "e.g. Shop listing helper" : "जैसे: दुकान लिस्टिंग सहायक"}
          />
        </label>
        {!agent && (
          <p className="custom-agent-hint">
            {en
              ? "Just write a name and tap Create. Instructions, tools and suggested questions will be filled automatically."
              : "सिर्फ़ नाम लिखें और \"बनाएँ\" दबाएँ। निर्देश, टूल और सुझाए गए सवाल अपने-आप भर जाएँगे।"}
          </p>
        )}

        {agent && (
          <button
            type="button"
            className="custom-agent-toggle"
            aria-expanded={editOpen}
            onClick={() => setEditOpen((v) => !v)}
          >
            {editOpen
              ? en
                ? "Close edit options"
                : "एडिट बंद करें"
              : en
                ? "Open edit options"
                : "एडिट खोलें"}
          </button>
        )}

        {agent && editOpen && (
          <>
            <label className="custom-agent-news-toggle">
              <input
                type="checkbox"
                checked={showNews}
                onChange={(e) => {
                  setShowNews(e.target.checked);
                  writePrefs({ ...readPrefs(), showNews: e.target.checked });
                }}
              />
              <span>{en ? "Show news on home" : "होम पर खबरें दिखाएँ"}</span>
            </label>

            <label className="custom-agent-field">
              <span>{en ? "Instructions (editable)" : "निर्देश (आप बदल सकते हैं)"}</span>
              <textarea
                value={instructions}
                maxLength={INSTRUCTIONS_MAX}
                rows={8}
                onChange={(e) => setInstructions(e.target.value)}
              />
              <small>
                {instructions.length}/{INSTRUCTIONS_MAX}
              </small>
            </label>

            <fieldset className="custom-agent-field custom-agent-tools">
              <legend>{en ? "Tools" : "टूल्स"}</legend>
              {(Object.keys(TOOL_LABELS) as (keyof AgentTools)[]).map((key) => (
                <label key={key} className="custom-agent-check">
                  <input
                    type="checkbox"
                    checked={tools[key]}
                    onChange={(e) => setTools({ ...tools, [key]: e.target.checked })}
                  />
                  <span>{en ? TOOL_LABELS[key].en : TOOL_LABELS[key].hi}</span>
                </label>
              ))}
            </fieldset>

            <fieldset className="custom-agent-field custom-agent-tools">
              <legend>{en ? "Apps (only these are used by this agent)" : "ऐप्स (इस एजेंट में सिर्फ़ ये ऐप इस्तेमाल होंगे)"}</legend>
              {connectedApps === null ? null : connectedApps.length === 0 && apps.length === 0 ? (
                <small>
                  {en
                    ? "No app is connected yet. Connect one from the Apps page."
                    : "अभी कोई ऐप नहीं जुड़ा है। ऐप्स पेज से पहले ऐप जोड़ें।"}
                </small>
              ) : (
                [...new Set([...connectedApps ?? [], ...apps])].map((slug) => (
                  <label key={slug} className="custom-agent-check">
                    <input
                      type="checkbox"
                      checked={apps.includes(slug)}
                      onChange={(e) =>
                        setApps(e.target.checked ? [...apps, slug] : apps.filter((a) => a !== slug))
                      }
                    />
                    <span>{appLabel(slug)}</span>
                  </label>
                ))
              )}
            </fieldset>

            <label className="custom-agent-field">
              <span>{en ? "Reply language" : "जवाब की भाषा"}</span>
              <select value={language} onChange={(e) => setLanguage(e.target.value as AgentLang)}>
                <option value="auto">{en ? "Auto (same as the question)" : "अपने-आप (सवाल जिस भाषा में हो)"}</option>
                <option value="hi">{en ? "Hindi" : "हिंदी"}</option>
                <option value="hinglish">{en ? "Hinglish (Hindi + English)" : "हिंग्लिश (हिंदी + English)"}</option>
                <option value="en">English</option>
              </select>
              <small>
                {language === "auto"
                  ? en
                    ? "AI replies in the language you write in."
                    : "AI उसी भाषा में जवाब देगा जिसमें आप लिखेंगे।"
                  : en
                    ? "The agent always replies in this language."
                    : "एजेंट हमेशा इसी भाषा में जवाब देगा।"}
              </small>
            </label>

            <fieldset className="custom-agent-field">
              <legend>{en ? "Suggested questions (shown in chat)" : "सुझाए गए सवाल (चैट में दिखेंगे)"}</legend>
              {starters.map((s, i) => (
                <input
                  key={i}
                  value={s}
                  maxLength={120}
                  onChange={(e) => setStarters(starters.map((x, j) => (j === i ? e.target.value : x)))}
                  placeholder={en ? `Question ${i + 1}` : `सवाल ${i + 1}`}
                />
              ))}
            </fieldset>
          </>
        )}

        {error && <p className="custom-agent-error" role="alert">{error}</p>}

        {agent && !agent.shared && (
          <>
          {analytics && (
            <div className="custom-agent-analytics" aria-label={en ? "Agent analytics" : "एजेंट की जानकारी"}>
              <div className="custom-agent-stats">
                <div>
                  <strong>{analytics.total_chats}</strong>
                  <span>{en ? "Total chats" : "कुल चैट"}</span>
                </div>
                <div>
                  <strong>{analytics.unique_users}</strong>
                  <span>{en ? "Unique users" : "अलग-अलग लोग"}</span>
                </div>
              </div>
              <p className="custom-agent-hint">{en ? "Last 14 days" : "पिछले 14 दिन"}</p>
              <div className="custom-agent-bars">
                {(() => {
                  const max = Math.max(1, ...analytics.chats_last_14_days.map((d) => d.count));
                  return analytics.chats_last_14_days.map((d) => (
                    <span
                      key={d.date}
                      className="custom-agent-bar"
                      style={{ height: `${Math.round((d.count / max) * 100)}%` }}
                      title={`${d.date}: ${d.count}`}
                    />
                  ));
                })()}
              </div>
              {analytics.recent.length > 0 && (
                <>
                  <p className="custom-agent-hint">{en ? "Recent chats" : "हाल की चैट"}</p>
                  <ul className="custom-agent-recent">
                    {analytics.recent.map((r, i) => (
                      <li key={`${r.created_at}-${i}`}>
                        <span>{r.title}</span>
                        <small>{r.created_at.slice(0, 10)}</small>
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </div>
          )}
          <div className="custom-agent-sharebox">
            <p className="custom-agent-hint">
              {en
                ? "Live link: people who open it chat with this agent. Your files stay with you and only matching parts reach their chat."
                : "लाइव लिंक: इसे खोलने वाले इसी एजेंट से चैट करेंगे। आपकी फ़ाइलें आपके पास रहेंगी, और सिर्फ़ सवाल से मिलते हिस्से उनकी चैट तक जाएँगे।"}
            </p>
            <fieldset className="custom-agent-access">
              <legend>{en ? "Who can open the live link" : "लाइव लिंक कौन खोल सकता है"}</legend>
              {(["public", "password", "private"] as const).map((mode) => (
                <label key={mode}>
                  <input
                    type="radio"
                    name="live-access"
                    checked={liveAccess === mode}
                    onChange={() => setLiveAccess(mode)}
                  />
                  {mode === "public"
                    ? en ? "Anyone with the link" : "लिंक वाला कोई भी"
                    : mode === "password"
                      ? en ? "Link + password" : "लिंक और पासवर्ड"
                      : en ? "Closed (no new people)" : "बंद (नए लोग नहीं)"}
                </label>
              ))}
              {liveAccess === "password" && (
                <input
                  type="password"
                  value={livePassword}
                  onChange={(e) => setLivePassword(e.target.value)}
                  autoComplete="off"
                  placeholder={en ? "Password (4 to 64 characters)" : "पासवर्ड (4 से 64 अक्षर)"}
                />
              )}
            </fieldset>
            {live ? (
              <>
                <p className="custom-agent-hint">
                  {en ? `Joined: ${live.member_count}` : `अब तक जुड़े: ${live.member_count}`}
                </p>
                <input
                  className="custom-agent-shareurl"
                  readOnly
                  value={`${window.location.origin}${live.url}`}
                  onFocus={(e) => e.currentTarget.select()}
                  id="live-share-url"
                />
                {liveQr && (
                  <img
                    className="custom-agent-qr"
                    src={liveQr}
                    alt={en ? "QR code for the live link" : "लाइव लिंक का QR कोड"}
                    width={240}
                    height={240}
                  />
                )}
                <button
                  type="button"
                  className="custom-agent-share"
                  onClick={() =>
                    void copyLink(`${window.location.origin}${live.url}`, document.getElementById("live-share-url") as HTMLInputElement | null)
                  }
                >
                  {copiedUrl === `${window.location.origin}${live.url}`
                    ? en ? "Copied" : "कॉपी हो गया"
                    : en ? "Copy link" : "लिंक कॉपी करें"}
                </button>
                <button type="button" className="custom-agent-share" onClick={() => void stopLive()} disabled={liveBusy}>
                  {en ? "Stop live link" : "लाइव लिंक बंद करें"}
                </button>
              </>
            ) : (
              <button type="button" className="custom-agent-share" onClick={() => void makeLive()} disabled={liveBusy}>
                {en ? "Create live link" : "लाइव लिंक बनाएँ"}
              </button>
            )}
          </div>
          </>
        )}

        {agent && !agent.shared && (
          <div className="custom-agent-sharebox">
            <button type="button" className="custom-agent-share" onClick={() => void share()} disabled={shareBusy}>
              {en ? "Share agent link" : "एजेंट लिंक शेयर करें"}
            </button>
            {shareUrl && (
              <>
                <p className="custom-agent-hint">
                  {copied
                    ? en ? "Link copied. " : "लिंक कॉपी हो गया। "
                    : ""}
                  {en
                    ? "Your friend gets a copy of this saved agent (name, instructions, suggested questions). Your apps and data are not shared."
                    : "दोस्त को इस एजेंट का रीमिक्स मिलेगा (नाम, भूमिका और सुझाए गए सवाल वही, निर्देश नए सिरे से)। आपके ऐप्स और डेटा नहीं जाते।"}
                </p>
                <input className="custom-agent-shareurl" readOnly value={shareUrl} onFocus={(e) => e.currentTarget.select()} id="agent-share-url" />
                <button
                  type="button"
                  className="custom-agent-share"
                  onClick={() => void copyLink(shareUrl, document.getElementById("agent-share-url") as HTMLInputElement | null)}
                >
                  {copiedUrl === shareUrl ? (en ? "Copied" : "कॉपी हो गया") : en ? "Copy link" : "लिंक कॉपी करें"}
                </button>
                <a
                  className="custom-agent-whatsapp"
                  href={`https://wa.me/?text=${encodeURIComponent(`${agent.name} ${en ? "agent on Sthamly" : "एजेंट, Sthamly पर"}: ${shareUrl}`)}`}
                  target="_blank"
                  rel="noreferrer"
                >
                  {en ? "Send on WhatsApp" : "WhatsApp पर भेजें"}
                </a>
              </>
            )}
          </div>
        )}

        {agent && editOpen && <AgentFiles agentId={agent.id} getToken={getToken} en={en} />}

        {agent && onDeleted && (
          <div className="custom-agent-danger">
            {confirmDelete ? (
              <>
                <span>{en ? "Delete this agent permanently?" : "यह एजेंट हमेशा के लिए हटाएँ?"}</span>
                <button
                  type="button"
                  className="custom-agent-delete"
                  disabled={busy}
                  onClick={() =>
                    run(async (token) => {
                      await deleteCustomAgentApi(token, agent.id);
                      onDeleted(agent.id);
                      onClose();
                    })
                  }
                >
                  {en ? "Yes, delete" : "हाँ, हटाएँ"}
                </button>
              </>
            ) : (
              <button type="button" className="custom-agent-delete" onClick={() => setConfirmDelete(true)} disabled={busy}>
                {en ? "Delete agent" : "एजेंट हटाएँ"}
              </button>
            )}
          </div>
        )}

        <div className="custom-agent-actions">
          <button type="button" className="custom-agent-cancel" onClick={onClose} disabled={busy}>
            {en ? "Cancel" : "रद्द करें"}
          </button>
          {!agent ? (
            <button type="button" className="custom-agent-save" onClick={create} disabled={busy || name.trim().length === 0}>
              {busy ? (en ? "Creating…" : "बन रहा है…") : en ? "Create agent" : "एजेंट बनाएँ"}
            </button>
          ) : (
            <button type="button" className="custom-agent-save" onClick={save} disabled={busy || name.trim().length === 0}>
              {busy ? (en ? "Saving…" : "सेव हो रहा है…") : en ? "Save agent" : "एजेंट सेव करें"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
