// Sthamly AI web: "शेड्यूल" page. Ek sawaal likhein, samay chunein, Sthamly us samay jawab banakar chat mein rakhega.
// Feature 'schedule' band ho to App.tsx ka FeatureGate seedha /chat par bhej deta hai.

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../auth/AuthProvider";
import {
  cancelSchedule,
  createSchedule,
  listSchedules,
  ScheduleApiError,
  type Schedule,
} from "../api/schedules";
import "./SchedulePage.css";

const MAX_PROMPT_CHARS = 500;
const STATUS_LABEL: Record<Schedule["status"], string> = {
  pending: "बाकी है",
  running: "चल रहा है",
  done: "हो गया",
  failed: "नहीं हो सका",
  cancelled: "रद्द",
};

// Browser ke local samay ko datetime-local input ki shakl (YYYY-MM-DDTHH:mm) mein.
function toLocalInput(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function formatWhen(iso: string): string {
  return new Date(iso).toLocaleString("hi-IN", { dateStyle: "medium", timeStyle: "short" });
}

export function SchedulePage() {
  const { getAccessToken } = useAuth();
  const [schedules, setSchedules] = useState<Schedule[] | null>(null);
  const [prompt, setPrompt] = useState("");
  const [when, setWhen] = useState(() => toLocalInput(new Date(Date.now() + 60 * 60 * 1000)));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const token = await getAccessToken();
      if (!token) throw new ScheduleApiError(401, "पहले लॉग-इन करें।");
      setSchedules(await listSchedules(token));
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "कुछ गड़बड़ हो गई।");
    }
  }, [getAccessToken]);

  useEffect(() => {
    void load();
  }, [load]);

  async function onCreate(e: FormEvent) {
    e.preventDefault();
    const text = prompt.trim();
    if (text.length === 0) {
      setError("सवाल लिखें।");
      return;
    }
    const runAt = new Date(when);
    if (Number.isNaN(runAt.getTime())) {
      setError("समय सही नहीं है।");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const token = await getAccessToken();
      if (!token) throw new ScheduleApiError(401, "पहले लॉग-इन करें।");
      await createSchedule(token, text, runAt);
      setPrompt("");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "कुछ गड़बड़ हो गई।");
    } finally {
      setBusy(false);
    }
  }

  async function onCancel(id: string) {
    setError(null);
    try {
      const token = await getAccessToken();
      if (!token) throw new ScheduleApiError(401, "पहले लॉग-इन करें।");
      await cancelSchedule(token, id);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "कुछ गड़बड़ हो गई।");
    }
  }

  return (
    <main className="sch">
      <header className="sch-head">
        <Link to="/chat" className="sch-back">← चैट</Link>
        <h1>शेड्यूल</h1>
      </header>

      <form className="sch-form" onSubmit={onCreate}>
        <label className="sch-label">
          सवाल
          <textarea
            value={prompt}
            maxLength={MAX_PROMPT_CHARS}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="जैसे: आज मंडी में प्याज़ का भाव क्या रहा?"
            rows={3}
          />
        </label>
        <label className="sch-label">
          कब पूछें
          <input
            type="datetime-local"
            value={when}
            onChange={(e) => setWhen(e.target.value)}
          />
        </label>
        <p className="sch-hint">समय कम से कम 5 मिनट बाद का हो। जवाब लगभग 15 मिनट के अंदर आएगा।</p>
        <button type="submit" className="sch-submit" disabled={busy}>
          {busy ? "रख रहे हैं…" : "शेड्यूल करें"}
        </button>
      </form>

      {error && <p className="sch-error" role="alert">{error}</p>}

      <section className="sch-list" aria-label="आपके शेड्यूल">
        {schedules === null && <p className="sch-muted">लोड हो रहा है…</p>}
        {schedules !== null && schedules.length === 0 && <p className="sch-muted">अभी कोई शेड्यूल नहीं है।</p>}
        {schedules?.map((s) => (
          <article key={s.id} className="sch-item">
            <div className="sch-item-top">
              <span className={`sch-status sch-status-${s.status}`}>{STATUS_LABEL[s.status]}</span>
              <span className="sch-when">{formatWhen(s.run_at)}</span>
            </div>
            <p className="sch-prompt">{s.prompt}</p>
            <div className="sch-item-actions">
              {s.conversation_id && (
                <Link to={`/chat/${s.conversation_id}`} className="sch-open">जवाब देखें</Link>
              )}
              {s.status === "pending" && (
                <button type="button" className="sch-cancel" onClick={() => void onCancel(s.id)}>
                  रद्द करें
                </button>
              )}
            </div>
          </article>
        ))}
      </section>
    </main>
  );
}
