import { API_BASE } from "../lib/apiBase";
// Sthamly AI web: push-to-talk button (Blueprint 3.0, section 4 aur 10)
// Tap karo: recording shuru. Dobara tap: rok kar transcript lo. Cancel: bina bheje band.
// Audio recorder.ts se aata hai, /api/voice/turn par jaata hai, aur kahin store nahi hota.
// Transcript parent ko deta hai (onTranscript). Parent use input mein daale, user dekh kar bheje.
// Auto-stop (60 second ya size limit) par bhi saaf message aata hai, aur mic band ho jaata hai.

import { useEffect, useRef, useState } from "react";
import {
  createPushToTalkRecorder,
  MAX_RECORD_SECONDS,
  RecorderError,
  type PushToTalkRecorder,
  type RecordedAudio,
} from "./recorder";

type Phase = "idle" | "recording" | "transcribing";

export interface PushToTalkButtonProps {
  // Login token. Null ho to request nahi jaati.
  getToken: () => Promise<string | null>;
  // Transcript mila (khaali nahi). Parent isse input mein daalta hai.
  onTranscript: (text: string) => void;
  // Koi bhi error: message Hindi mein, seedha dikhane layak. code: mic ki vajah (friendlyFromMic ke liye).
  onError: (message: string, code?: string) => void;
  disabled?: boolean;
  // Whisper ko hint. Hinglish ke liye undefined chhodein.
  language?: "hi" | "en";
  // "orb": home par bada gol mic. Default: composer ke saath chhota.
  variant?: "default" | "orb";
}

const FALLBACK_MESSAGE = "आवाज़ को लिखा नहीं जा सका। दोबारा कोशिश करें।";
const EMPTY_TRANSCRIPT_MESSAGE = "आवाज़ साफ़ सुनाई नहीं दी। दोबारा बोलें।";
const NOT_LOGGED_IN_MESSAGE = "पहले लॉग-इन करें।";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isAbort(err: unknown): boolean {
  return err instanceof DOMException && err.name === "AbortError";
}

// Recorder ka error hai to uska Hindi message, warna generic.
function messageFor(err: unknown): string {
  if (err instanceof RecorderError) return err.message;
  return FALLBACK_MESSAGE;
}

function codeFor(err: unknown): string | undefined {
  return err instanceof RecorderError ? err.code : undefined;
}

// Worker ka error body: { error: { message } }. Galat ho to fallback.
async function readErrorMessage(res: Response): Promise<string> {
  try {
    const body: unknown = await res.json();
    const err = isRecord(body) ? body.error : undefined;
    if (isRecord(err) && typeof err.message === "string" && err.message.length > 0) {
      return err.message;
    }
  } catch {
    // body JSON nahi: fallback
  }
  return FALLBACK_MESSAGE;
}

// 75 seconds -> "01:15"
function formatElapsed(totalSeconds: number): string {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

function statusFor(phase: Phase, elapsed: number): string {
  if (phase === "recording") return `सुन रहा हूँ… ${formatElapsed(elapsed)}`;
  if (phase === "transcribing") return "लिख रहा हूँ…";
  return "";
}

function labelFor(phase: Phase): string {
  if (phase === "recording") return "रोकें और लिखें";
  if (phase === "transcribing") return "लिखा जा रहा है";
  return "आवाज़ से लिखें";
}

function MicIcon() {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="9" y="2" width="6" height="12" rx="3" />
      <path d="M5 10v1a7 7 0 0 0 14 0v-1" />
      <line x1="12" y1="18" x2="12" y2="22" />
    </svg>
  );
}

const ROUND_BUTTON_STYLE = {
  width: 42,
  height: 42,
  padding: 0,
  borderRadius: 999,
  display: "inline-flex",
  alignItems: "center",
  justifyContent: "center",
  flexShrink: 0,
} as const;

export function PushToTalkButton({
  getToken,
  onTranscript,
  onError,
  disabled = false,
  language,
  variant = "default",
}: PushToTalkButtonProps) {
  const [phase, setPhase] = useState<Phase>("idle");
  const [elapsed, setElapsed] = useState(0);

  const recorderRef = useRef<PushToTalkRecorder | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  // Ek waqt mein ek hi operation: start, stop ya transcribe. Double tap se dobara nahi chalta.
  const busyRef = useRef(false);

  // Callbacks ka latest version, taaki effects purane props na pakdein.
  const getTokenRef = useRef(getToken);
  const onTranscriptRef = useRef(onTranscript);
  const onErrorRef = useRef(onError);
  useEffect(() => {
    getTokenRef.current = getToken;
    onTranscriptRef.current = onTranscript;
    onErrorRef.current = onError;
  });

  // Recording ka timer. Agar recorder apne-aap ruk gaya (time ya size limit), to mic band karke message dikhayein.
  useEffect(() => {
    if (phase !== "recording") return;

    const startedAt = Date.now();
    setElapsed(0);

    const id = setInterval(() => {
      const seconds = Math.floor((Date.now() - startedAt) / 1000);
      setElapsed(seconds);

      const rec = recorderRef.current;
      if (rec !== null && !rec.recording) {
        // Recorder apne-aap band ho gaya: limit paar hui.
        recorderRef.current = null;
        rec.cancel();
        setPhase("idle");
        busyRef.current = false;
        onErrorRef.current(new RecorderError("too_long").message, "too_long");
      }
    }, 250);

    return () => clearInterval(id);
  }, [phase]);

  // Unmount par mic band, chalti request abort.
  useEffect(() => {
    return () => {
      recorderRef.current?.cancel();
      recorderRef.current = null;
      abortRef.current?.abort();
      abortRef.current = null;
    };
  }, []);

  async function startRecording(): Promise<void> {
    if (disabled || busyRef.current) return;
    busyRef.current = true;

    const rec = createPushToTalkRecorder();
    try {
      await rec.start();
      recorderRef.current = rec;
      setPhase("recording");
    } catch (err) {
      rec.cancel();
      onErrorRef.current(messageFor(err), codeFor(err));
    } finally {
      busyRef.current = false;
    }
  }

  async function stopAndSend(): Promise<void> {
    const rec = recorderRef.current;
    if (rec === null || busyRef.current) return;
    busyRef.current = true;
    recorderRef.current = null;

    let audio: RecordedAudio;
    try {
      audio = await rec.stop();
    } catch (err) {
      rec.cancel();
      setPhase("idle");
      busyRef.current = false;
      onErrorRef.current(messageFor(err), codeFor(err));
      return;
    }

    await transcribe(audio);
  }

  // Audio ko Worker ke /api/voice/turn par bhejta hai, aur transcript lautata hai.
  // busyRef yahin chhoota jaata hai (finally mein).
  async function transcribe(audio: RecordedAudio): Promise<void> {
    const controller = new AbortController();
    abortRef.current = controller;
    setPhase("transcribing");

    try {
      const token = await getTokenRef.current();
      if (!token) {
        onErrorRef.current(NOT_LOGGED_IN_MESSAGE);
        return;
      }

      const headers: Record<string, string> = {
        Authorization: `Bearer ${token}`,
        "Content-Type": audio.mimeType,
        // Same key se dobara aaye to Whisper dobara nahi chalta
        "Idempotency-Key": crypto.randomUUID(),
      };
      if (language !== undefined) headers["X-Language"] = language;

      const res = await fetch(`${API_BASE}/api/voice/turn`, {
        method: "POST",
        headers,
        body: audio.blob,
        signal: controller.signal,
      });

      if (!res.ok) {
        onErrorRef.current(await readErrorMessage(res));
        return;
      }

      const body: unknown = await res.json();
      const text =
        isRecord(body) && typeof body.transcript === "string" ? body.transcript.trim() : "";

      if (text.length === 0) {
        onErrorRef.current(EMPTY_TRANSCRIPT_MESSAGE, "empty");
        return;
      }
      onTranscriptRef.current(text);
    } catch (err) {
      if (isAbort(err)) return;
      onErrorRef.current(FALLBACK_MESSAGE);
    } finally {
      abortRef.current = null;
      busyRef.current = false;
      setPhase("idle");
    }
  }

  function cancelRecording(): void {
    const rec = recorderRef.current;
    recorderRef.current = null;
    rec?.cancel();
    busyRef.current = false;
    setPhase("idle");
  }

  function handlePrimary(): void {
    if (phase === "idle") {
      void startRecording();
    } else if (phase === "recording") {
      void stopAndSend();
    }
  }

  const status = statusFor(phase, elapsed);

  return (
    <div style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
      {phase === "recording" && (
        <button type="button" className="btn-ghost" onClick={cancelRecording} aria-label="रिकॉर्डिंग रद्द करें">
          रद्द करें
        </button>
      )}

      <button
        type="button"
        className={[
          phase === "recording" ? "btn-stop" : "btn-ghost",
          variant === "orb" ? "ptt-orb" : "",
        ]
          .filter(Boolean)
          .join(" ")}
        style={variant === "orb" ? undefined : ROUND_BUTTON_STYLE}
        onClick={handlePrimary}
        disabled={disabled || phase === "transcribing"}
        aria-label={labelFor(phase)}
        aria-pressed={phase === "recording"}
        title={`अधिकतम ${MAX_RECORD_SECONDS} सेकंड`}
      >
        <MicIcon />
      </button>

      {status !== "" && (
        <span className="muted small" aria-live="polite">
          {status}
        </span>
      )}
    </div>
  );
}```

## `web/src/pages/SettingsPage.tsx`

```tsx
import { API_BASE } from "../lib/apiBase";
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
import {
  ApiClientError,
  getProfile,
  updateProfile,
  type ProfileView,
} from "../api/client";

const DELETE_CONFIRM_TEXT = "DELETE_MY_DATA";
const NAME_MAX = 60;

const THEME_OPTIONS: Array<{ value: ThemeChoice; label: string; hint: string }> = [
  { value: "dark", label: "डार्क", hint: "डिफ़ॉल्ट। रात में आराम से पढ़ें।" },
  { value: "light", label: "लाइट", hint: "सफ़ेद पृष्ठभूमि, दिन की रोशनी में।" },
  { value: "system", label: "सिस्टम", hint: "फ़ोन की सेटिंग के हिसाब से।" },
  { value: "eye_care", label: "आई-केयर", hint: "गर्म रंग, आँखों पर कम ज़ोर।" },
];

function errorText(err: unknown): string {
  if (err instanceof ApiClientError) return err.message;
  return "कुछ गड़बड़ हो गई। दोबारा कोशिश करें।";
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
  const { choice: langChoice, setChoice } = useLang();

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
          throw new ApiClientError("unauthenticated", "पहले लॉग-इन करें।", false, null);
        }
        const res = await getProfile(token, ctrl.signal);
        if (ctrl.signal.aborted) return;
        setProfile(res.profile);
        setName(res.profile.display_name ?? "");
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") return;
        setError(errorText(err));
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
        throw new ApiClientError("unauthenticated", "पहले लॉग-इन करें।", false, null);
      }
      const res = await updateProfile(token, patch);
      setProfile(res.profile);
      setName(res.profile.display_name ?? "");
      setNotice(successMessage);
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  }

  function handleNameSubmit(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    const trimmed = name.trim();
    if (Array.from(trimmed).length > NAME_MAX) {
      setError(`नाम ${NAME_MAX} अक्षर से ज़्यादा नहीं हो सकता।`);
      return;
    }
    void applyPatch({ display_name: trimmed.length === 0 ? null : trimmed }, "नाम सहेज लिया गया।");
  }

  // Bhasha chunav: auto ya khud chuni hui bhasha. Chat ki bhasha isi se chalti hai.
  function handleLanguage(code: string): void {
    if (!isLangChoice(code)) return;
    setChoice(code);
    setNotice("भाषा बदल गई।");
  }

  function handleTheme(value: ThemeChoice): void {
    if (prefs.theme === value) return;
    changePrefs({ ...prefs, theme: value });
  }

  function handleHistoryToggle(enabled: boolean): void {
    void applyPatch(
      { history_enabled: enabled },
      enabled
        ? "इतिहास चालू हो गया।"
        : "इतिहास बंद हो गया। नई बातचीत सेव नहीं होगी।",
    );
  }

  function handleMemoryToggle(enabled: boolean): void {
    void applyPatch(
      { memory_enabled: enabled },
      enabled ? "याददाश्त चालू हो गई।" : "याददाश्त बंद हो गई।",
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
        throw new ApiClientError("unauthenticated", "पहले लॉग-इन करें।", false, null);
      }
      const res = await fetch(
        `${API_BASE}/api/user/export`,
        {
          method: "GET",
          headers: { Authorization: `Bearer ${token}` },
        },
      );
      if (!res.ok) {
        let code: ApiClientError["code"] = "internal";
        let message = "डेटा निर्यात नहीं हो सका। दोबारा कोशिश करें।";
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
      setNotice("आपका डेटा डाउनलोड हो गया।");
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  }

  async function handleDeleteData(): Promise<void> {
    if (busy) return;
    if (deleteText !== DELETE_CONFIRM_TEXT) {
      setError(`पुष्टि के लिए "${DELETE_CONFIRM_TEXT}" लिखें।`);
      return;
    }
    if (!window.confirm("सभी बातचीत हमेशा के लिए हट जाएँगी। क्या आप पक्का चाहते हैं?")) return;

    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const token = await getAccessToken();
      if (!token) {
        throw new ApiClientError("unauthenticated", "पहले लॉग-इन करें।", false, null);
      }
      const base = API_BASE;
      const res = await fetch(`${base}/api/user/data`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ confirm: DELETE_CONFIRM_TEXT }),
      });
      if (!res.ok) {
        throw new ApiClientError("internal", "डेटा नहीं हटाया जा सका। दोबारा कोशिश करें।", false, null);
      }
      const body = (await res.json()) as { conversations_deleted?: number };
      setDeleteText("");
      setNotice(`${body.conversations_deleted ?? 0} बातचीत हटा दी गईं।`);
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="settings-page">
      <header className="page-header">
        <Link to="/chat" className="btn-ghost">
          ← वापस चैट पर
        </Link>
        <h1>सेटिंग्स</h1>
      </header>

      {loading && <p className="muted">लोड हो रहा है…</p>}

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
            <h2 id="account-title">खाता</h2>
            <p className="muted small">{user?.email ?? ""}</p>

            <form className="settings-form" onSubmit={handleNameSubmit}>
              <label className="auth-field">
                <span>नाम</span>
                <input
                  type="text"
                  value={name}
                  maxLength={NAME_MAX}
                  onChange={(e) => setName(e.target.value)}
                  disabled={busy}
                />
              </label>
              <button type="submit" className="btn-primary" disabled={busy}>
                नाम सहेजें
              </button>
            </form>

            <fieldset className="lang-group" disabled={busy}>
              <legend>भाषा</legend>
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
                  {!opt.supported && <span className="muted small"> · जल्द</span>}
                </label>
              ))}
            </fieldset>
          </section>

          <section className="card" aria-labelledby="look-title">
            <h2 id="look-title">दिखावट और मोड</h2>

            <fieldset className="lang-group">
              <legend>थीम</legend>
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
                    {opt.label}
                    <span className="muted small"> · {opt.hint}</span>
                  </span>
                </label>
              ))}
            </fieldset>

            <label className="toggle">
              <input
                type="checkbox"
                checked={prefs.role === "partner"}
                onChange={(e) =>
                  changePrefs({ ...prefs, role: e.target.checked ? "partner" : "user" })
                }
              />
              <span>
                <strong>पार्टनर मोड (CSC / वकील)</strong>
                <br />
                <span className="muted small">चालू करने पर चैट की शुरुआत में पार्टनर के कार्ड दिखेंगे।</span>
              </span>
            </label>
          </section>

          <section className="card" aria-labelledby="privacy-title">
            <h2 id="privacy-title">गोपनीयता</h2>

            <label className="toggle">
              <input
                type="checkbox"
                checked={profile.history_enabled}
                onChange={(e) => handleHistoryToggle(e.target.checked)}
                disabled={busy}
              />
              <span>
                <strong>बातचीत का इतिहास सेव करें</strong>
                <span className="muted small">
                  बंद करने पर नई बातचीत सेव नहीं होगी, और पुरानी सूची नहीं दिखेगी।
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
                <strong>याददाश्त चालू करें</strong>
                <span className="muted small">
                  डिफ़ॉल्ट रूप से बंद है। चालू करने पर AI आपकी बातें याद रख सकता है।
                </span>
              </span>
            </label>
          </section>

          <section className="card" aria-labelledby="data-title">
            <h2 id="data-title">आपका डेटा</h2>

            <p className="muted small">
              आपका सारा डेटा एक JSON फ़ाइल में डाउनलोड कर सकते हैं: प्रोफ़ाइल, बातचीत और संदेश।
            </p>
            <button type="button" className="btn-ghost" onClick={() => void handleExport()} disabled={busy}>
              डेटा डाउनलोड करें
            </button>

            <div className="danger-zone">
              <h3>बातचीत हटाएँ</h3>
              <p className="muted small">
                यह सारी बातचीत हमेशा के लिए हटा देगा। खाता नहीं हटेगा। पुष्टि के लिए{" "}
                <code>{DELETE_CONFIRM_TEXT}</code> लिखें।
              </p>
              <input
                type="text"
                value={deleteText}
                onChange={(e) => setDeleteText(e.target.value)}
                placeholder={DELETE_CONFIRM_TEXT}
                disabled={busy}
                aria-label="पुष्टि लिखें"
              />
              <button
                type="button"
                className="btn-danger"
                onClick={() => void handleDeleteData()}
                disabled={busy || deleteText !== DELETE_CONFIRM_TEXT}
              >
                सारी बातचीत हटाएँ
              </button>
            </div>
          </section>
        </>
      )}
    </main>
  );
}```