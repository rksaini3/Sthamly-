// Sthamly AI web: settings (Blueprint 3.0, section 9 aur 10)
// Profile (naam, bhasha), dikhavat (theme, partner mode), privacy toggles (history, memory), data export aur data delete.
// Memory default off hai (blueprint 8). Delete sirf conversations hatata hai, account nahi.
// Bhasha aur history/memory ka change Worker par jaata hai. Theme sirf is device par yaad rehta hai.

import { useEffect, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { applyPrefs, readPrefs, writePrefs, type Prefs, type ThemeChoice } from "../lib/prefs";
import { LANGUAGE_OPTIONS } from "../lib/languages";
import { isLangChoice } from "../lib/lang";
import { useLang } from "../lib/langContext";
import { useAuth } from "../auth/AuthProvider";
import { API_BASE } from "../lib/apiBase";
import { ApiKeysCard } from "../components/ApiKeysCard";
import { WhatsAppCard } from "../components/WhatsAppCard";
import { MemorySettings } from "../components/MemorySettings";
import { ProjectsSettings } from "../components/ProjectsSettings";
import { AppReviewCard } from "../components/AppReviewCard";
import { enablePush, pushSupported } from "../lib/push";
import {
  ApiClientError,
  getProfile,
  updateProfile,
  type ProfileView,
} from "../api/client";

const DELETE_CONFIRM_TEXT = "DELETE_MY_DATA";
const NAME_MAX = 60;

const THEME_OPTIONS: Array<{ value: ThemeChoice; label: string; hint: string; labelEn: string; hintEn: string }> = [
  { value: "dark", label: "डार्क", hint: "डिफ़ॉल्ट। रात में आराम से पढ़ें।", labelEn: "Dark", hintEn: "Default. Easy on the eyes at night." },
  { value: "light", label: "लाइट", hint: "सफ़ेद पृष्ठभूमि, दिन की रोशनी में।", labelEn: "Light", hintEn: "White background, for daylight." },
  { value: "system", label: "सिस्टम", hint: "फ़ोन की सेटिंग के हिसाब से।", labelEn: "System", hintEn: "Follows your phone settings." },
  { value: "eye_care", label: "आई-केयर", hint: "गर्म रंग, आँखों पर कम ज़ोर।", labelEn: "Eye care", hintEn: "Warm colours, easier on the eyes." },
];

function errorText(err: unknown, uiLang: "hi" | "en" = "hi"): string {
  if (err instanceof ApiClientError) return err.message;
  // Asli error ka prakaar (jaise TypeError) dikhta hai, taaki kaaran pakadna aasan ho.
  const kind = err instanceof Error ? err.name : "unknown";
  return uiLang === "en"
    ? `Something went wrong (${kind}). Please try again.`
    : `कुछ गड़बड़ हो गई (${kind})। दोबारा कोशिश करें।`;
}

// Export file browser mein download karta hai. Blob URL turant free hota hai.
function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 0);
}

export function SettingsPage() {
  const { getAccessToken, user } = useAuth();
  const { choice: langChoice, setChoice, lang: uiLang } = useLang();
  const tx = (hi: string, en: string): string => (uiLang === "en" ? en : hi);
  const [pushMsg, setPushMsg] = useState("");

  const [profile, setProfile] = useState<ProfileView | null>(null);
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  // Partner mode, akshar ka aakar aur theme: yahin se badalte hain, chat screen par ye bhi dikhta hai.
  const [prefs, setPrefs] = useState<Prefs>(() => readPrefs());

  function changePrefs(next: Prefs): void {
    setPrefs(next);
    writePrefs(next);
    applyPrefs(next);
  }
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [deleteText, setDeleteText] = useState("");

  // Pehli baar profile load karna.
  useEffect(() => {
    const ctrl = new AbortController();

    (async () => {
      try {
        const token = await getAccessToken();
        if (!token) {
          throw new ApiClientError("unauthenticated", tx("पहले लॉग-इन करें।", "Please log in first."), false, null);
        }
        const res = await getProfile(token, ctrl.signal);
        if (ctrl.signal.aborted) return;
        setProfile(res.profile);
        setName(res.profile.display_name ?? "");
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") return;
        setError(errorText(err, uiLang));
      } finally {
        if (!ctrl.signal.aborted) setLoading(false);
      }
    })();

    return () => ctrl.abort();
  }, [getAccessToken]);

  // Ek hi jagah se patch: Worker ka response hi naya state banta hai.
  async function applyPatch(
    patch: Partial<Pick<ProfileView, "display_name" | "language" | "history_enabled" | "memory_enabled">>,
    successMessage: string,
  ): Promise<void> {
    if (busy) return;
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const token = await getAccessToken();
      if (!token) {
        throw new ApiClientError("unauthenticated", tx("पहले लॉग-इन करें।", "Please log in first."), false, null);
      }
      const res = await updateProfile(token, patch);
      setProfile(res.profile);
      setName(res.profile.display_name ?? "");
      setNotice(successMessage);
    } catch (err) {
      setError(errorText(err, uiLang));
    } finally {
      setBusy(false);
    }
  }

  function handleNameSubmit(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    const trimmed = name.trim();
    if (Array.from(trimmed).length > NAME_MAX) {
      setError(tx(`नाम ${NAME_MAX} अक्षर से ज़्यादा नहीं हो सकता।`, `Name cannot be longer than ${NAME_MAX} characters.`));
      return;
    }
    void applyPatch({ display_name: trimmed.length === 0 ? null : trimmed }, tx("नाम सहेज लिया गया।", "Name saved."));
  }

  // Bhasha chunav: auto ya khud chuni hui bhasha. Chat ki bhasha isi se chalti hai.
  function handleLanguage(code: string): void {
    if (!isLangChoice(code)) return;
    setChoice(code);
    setNotice(tx("भाषा बदल गई।", "Language changed."));
  }

  function handleTheme(value: ThemeChoice): void {
    if (prefs.theme === value) return;
    changePrefs({ ...prefs, theme: value });
  }

  function handleHistoryToggle(enabled: boolean): void {
    void applyPatch(
      { history_enabled: enabled },
      enabled
        ? tx("इतिहास चालू हो गया।", "Chat history is on.")
        : tx("इतिहास बंद हो गया। नई बातचीत सेव नहीं होगी।", "Chat history is off. New chats will not be saved."),
    );
  }

  function handleMemoryToggle(enabled: boolean): void {
    void applyPatch(
      { memory_enabled: enabled },
      enabled ? tx("याददाश्त चालू हो गई।", "Memory is on.") : tx("याददाश्त बंद हो गई।", "Memory is off."),
    );
  }

  async function handleExport(): Promise<void> {
    if (busy) return;
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const token = await getAccessToken();
      if (!token) {
        throw new ApiClientError("unauthenticated", tx("पहले लॉग-इन करें।", "Please log in first."), false, null);
      }
      const res = await fetch(`${API_BASE}/api/user/export`, {
        method: "GET",
        headers: { Authorization: `Bearer ${token}`, Accept: "application/json" },
      });
      if (!res.ok) {
        let code: ApiClientError["code"] = "internal";
        let message = tx("डेटा निर्यात नहीं हो सका। दोबारा कोशिश करें।", "Could not export data. Please try again.");
        try {
          const body = (await res.json()) as { error?: { code?: string; message?: string } };
          if (body.error?.message) message = body.error.message;
          if (body.error?.code === "unauthenticated") code = "unauthenticated";
        } catch {
          // body galat hai: default message
        }
        throw new ApiClientError(code, message, false, null);
      }
      const blob = await res.blob();
      const date = new Date().toISOString().slice(0, 10);
      downloadBlob(blob, `sthamly-export-${date}.json`);
      setNotice(tx("आपका डेटा डाउनलोड हो गया।", "Your data has been downloaded."));
    } catch (err) {
      setError(errorText(err, uiLang));
    } finally {
      setBusy(false);
    }
  }

  async function handleDeleteData(): Promise<void> {
    if (busy) return;
    if (deleteText !== DELETE_CONFIRM_TEXT) {
      setError(tx(`पुष्टि के लिए "${DELETE_CONFIRM_TEXT}" लिखें।`, `Type "${DELETE_CONFIRM_TEXT}" to confirm.`));
      return;
    }
    if (!window.confirm(tx("सभी बातचीत हमेशा के लिए हट जाएँगी। क्या आप पक्का चाहते हैं?", "All conversations will be deleted permanently. Are you sure?"))) return;

    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const token = await getAccessToken();
      if (!token) {
        throw new ApiClientError("unauthenticated", tx("पहले लॉग-इन करें।", "Please log in first."), false, null);
      }
      const res = await fetch(`${API_BASE}/api/user/data`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ confirm: DELETE_CONFIRM_TEXT }),
      });
      if (!res.ok) {
        throw new ApiClientError("internal", tx("डेटा नहीं हटाया जा सका। दोबारा कोशिश करें।", "Could not delete data. Please try again."), false, null);
      }
      const body = (await res.json()) as { conversations_deleted?: number };
      setDeleteText("");
      setNotice(tx(`${body.conversations_deleted ?? 0} बातचीत हटा दी गईं।`, `${body.conversations_deleted ?? 0} conversations deleted.`));
    } catch (err) {
      setError(errorText(err, uiLang));
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="settings-page">
      <header className="page-header">
        <Link to="/chat" className="btn-ghost">
          {tx("← वापस चैट पर", "← Back to chat")}
        </Link>
        <h1>{tx("सेटिंग्स", "Settings")}</h1>
      </header>

      {loading && <p className="muted">{tx("लोड हो रहा है…", "Loading…")}</p>}

      {error !== null && (
        <p className="page-error" role="alert">
          {error}
        </p>
      )}
      {notice !== null && (
        <p className="page-notice" role="status">
          {notice}
        </p>
      )}

      {!loading && profile !== null && (
        <>
          <section className="card" aria-labelledby="account-title">
            <h2 id="account-title">{tx("खाता", "Account")}</h2>
            <p className="muted small">{user?.email ?? ""}</p>

            <form className="settings-form" onSubmit={handleNameSubmit}>
              <label className="auth-field">
                <span>{tx("नाम", "Name")}</span>
                <input
                  type="text"
                  value={name}
                  maxLength={NAME_MAX}
                  onChange={(e) => setName(e.target.value)}
                  disabled={busy}
                />
              </label>
              <button type="submit" className="btn-primary" disabled={busy}>
                {tx("नाम सहेजें", "Save name")}
              </button>
            </form>

            <fieldset className="lang-group" disabled={busy}>
              <legend>{tx("भाषा", "Language")}</legend>
              {LANGUAGE_OPTIONS.map((opt) => (
                <label key={opt.code} className="radio">
                  <input
                    type="radio"
                    name="language"
                    value={opt.code}
                    checked={langChoice === opt.code}
                    disabled={!opt.supported}
                    onChange={() => handleLanguage(opt.code)}
                  />
                  {opt.label}
                  {!opt.supported && <span className="muted small"> · {tx("जल्द", "Soon")}</span>}
                </label>
              ))}
            </fieldset>
          </section>

          <section className="card" aria-labelledby="push-title">
            <h2 id="push-title">{tx("सूचनाएँ", "Notifications")}</h2>
            <p className="muted small">{tx("रिमाइंडर तैयार होने पर फ़ोन पर सूचना आएगी।", "You will get a phone notification when a reminder is ready.")}</p>
            {pushSupported() ? (
              <button
                type="button"
                onClick={async () => {
                  setPushMsg("…");
                  try {
                    const token = await getAccessToken();
                    if (!token) {
                      setPushMsg(tx("पहले लॉग-इन करें।", "Please log in first."));
                      return;
                    }
                    const r = await enablePush(token);
                    setPushMsg(
                      r === "on"
                        ? tx("सूचनाएँ चालू हैं।", "Notifications are on.")
                        : r === "denied"
                          ? tx("सूचनाओं की अनुमति नहीं दी गई।", "Notification permission was not given.")
                          : tx("यह browser सूचनाएँ सपोर्ट नहीं करता।", "This browser does not support notifications."),
                    );
                  } catch {
                    setPushMsg(tx("सूचनाएँ चालू नहीं हो सकीं। दोबारा कोशिश करें।", "Could not turn on notifications. Please try again."));
                  }
                }}
              >
                {tx("सूचनाएँ चालू करें", "Turn on notifications")}
              </button>
            ) : (
              <p className="muted small">{tx("इस browser में सूचनाएँ उपलब्ध नहीं हैं।", "Notifications are not available in this browser.")}</p>
            )}
            {pushMsg && <p className="muted small">{pushMsg}</p>}
          </section>

          <section className="card" aria-labelledby="look-title">
            <h2 id="look-title">{tx("दिखावट और मोड", "Appearance and mode")}</h2>

            <fieldset className="lang-group">
              <legend>{tx("थीम", "Theme")}</legend>
              {THEME_OPTIONS.map((opt) => (
                <label key={opt.value} className="radio">
                  <input
                    type="radio"
                    name="theme"
                    value={opt.value}
                    checked={prefs.theme === opt.value}
                    onChange={() => handleTheme(opt.value)}
                  />
                  <span>
                    {tx(opt.label, opt.labelEn)}
                    <span className="muted small"> · {tx(opt.hint, opt.hintEn)}</span>
                  </span>
                </label>
              ))}
            </fieldset>

            <label className="toggle">
              <input
                type="checkbox"
                checked={prefs.showNews}
                onChange={(e) => changePrefs({ ...prefs, showNews: e.target.checked })}
              />
              <span>
                {tx("होम पर खबरें दिखाएँ", "Show news on home")}
                <span className="muted small"> · {tx("बंद करने पर होम स्क्रीन पर खबरें नहीं आएँगी।", "Turn off to hide news on the home screen.")}</span>
              </span>
            </label>

            <label className="toggle">
              <input
                type="checkbox"
                checked={prefs.tutorMode}
                onChange={(e) => changePrefs({ ...prefs, tutorMode: e.target.checked })}
              />
              <span>
                {tx("ट्यूटर मोड", "Tutor mode")}
                <span className="muted small"> · {tx("कॉन्सेप्ट समझाए, पूरा असाइनमेंट न लिखे। खबरें नहीं दिखतीं।", "Explains concepts step by step, does not write full assignments. No news.")}</span>
              </span>
            </label>

            <label className="toggle">
              <input
                type="checkbox"
                checked={prefs.role === "partner"}
                onChange={(e) =>
                  changePrefs({ ...prefs, role: e.target.checked ? "partner" : "user" })
                }
              />
              <span>
                <strong>{tx("पार्टनर मोड (CSC / वकील)", "Partner mode (CSC / lawyer)")}</strong>
                <br />
                <span className="muted small">{tx("चालू करने पर चैट की शुरुआत में पार्टनर के कार्ड दिखेंगे।", "When on, partner cards will show at the start of chat.")}</span>
              </span>
            </label>
          </section>

          <section className="card" aria-labelledby="privacy-title">
            <h2 id="privacy-title">{tx("गोपनीयता", "Privacy")}</h2>

            <label className="toggle">
              <input
                type="checkbox"
                checked={profile.history_enabled}
                onChange={(e) => handleHistoryToggle(e.target.checked)}
                disabled={busy}
              />
              <span>
                <strong>{tx("बातचीत का इतिहास सेव करें", "Save chat history")}</strong>
                <span className="muted small">
                  {tx("बंद करने पर नई बातचीत सेव नहीं होगी, और पुरानी सूची नहीं दिखेगी।", "When off, new chats will not be saved and the old list will be hidden.")}
                </span>
              </span>
            </label>

            <label className="toggle">
              <input
                type="checkbox"
                checked={profile.memory_enabled}
                onChange={(e) => handleMemoryToggle(e.target.checked)}
                disabled={busy}
              />
              <span>
                <strong>{tx("याददाश्त चालू करें", "Turn on memory")}</strong>
                <span className="muted small">
                  {tx("डिफ़ॉल्ट रूप से बंद है। चालू करने पर Sthamly आपकी बातें याद रख सकता है।", "Off by default. When on, Sthamly can remember your details.")}
                </span>
              </span>
            </label>
          </section>

          <section className="card" aria-labelledby="projects-title">
            <h2 id="projects-title">{tx("प्रोजेक्ट", "Projects")}</h2>
            <ProjectsSettings />
          </section>

          <section className="card" aria-labelledby="app-review-title">
            <h2 id="app-review-title">{tx("ऐप की समीक्षा", "Rate the app")}</h2>
            <AppReviewCard />
          </section>

          <section className="card" aria-labelledby="memory-title">
            <h2 id="memory-title">{tx("सहेजी गई बातें", "Saved memories")}</h2>
            <MemorySettings />
          </section>

          <ApiKeysCard />
          <WhatsAppCard />

          <section className="card" aria-labelledby="team-link-title">
            <h2 id="team-link-title">Team</h2>
            <p>संगठन बनाएँ, सदस्य जोड़ें और भूमिका तय करें।</p>
            <Link to="/team" className="btn-ghost">Team खोलें</Link>
          </section>

          <section className="card" aria-labelledby="data-title">
            <h2 id="data-title">{tx("आपका डेटा", "Your data")}</h2>

            <p className="muted small">
              {tx("आपका सारा डेटा एक JSON फ़ाइल में डाउनलोड कर सकते हैं: प्रोफ़ाइल, बातचीत और संदेश।", "You can download all your data as one JSON file: profile, conversations and messages.")}
            </p>
            <button type="button" className="btn-ghost" onClick={() => void handleExport()} disabled={busy}>
              {tx("डेटा डाउनलोड करें", "Download data")}
            </button>

            <div className="danger-zone">
              <h3>{tx("बातचीत हटाएँ", "Delete conversations")}</h3>
              <p className="muted small">
                {tx("यह सारी बातचीत हमेशा के लिए हटा देगा। खाता नहीं हटेगा। पुष्टि के लिए", "This permanently deletes all your conversations. Your account will not be deleted. To confirm,")}{" "}
                <code>{DELETE_CONFIRM_TEXT}</code> {tx("लिखें।", "type it.")}
              </p>
              <input
                type="text"
                value={deleteText}
                onChange={(e) => setDeleteText(e.target.value)}
                placeholder={DELETE_CONFIRM_TEXT}
                disabled={busy}
                aria-label={tx("पुष्टि लिखें", "Type to confirm")}
              />
              <button
                type="button"
                className="btn-danger"
                onClick={() => void handleDeleteData()}
                disabled={busy || deleteText !== DELETE_CONFIRM_TEXT}
              >
                {tx("सारी बातचीत हटाएँ", "Delete all conversations")}
              </button>
            </div>
          </section>
        </>
      )}
    </main>
  );
}