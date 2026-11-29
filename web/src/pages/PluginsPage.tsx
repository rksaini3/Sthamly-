// Sthamly AI web: "प्लगइन्स" page. Chhote tools: GST, मार्जिन/छूट, रिमाइंडर, नोट्स.
// GST aur मार्जिन login ke bina bhi chalte hain. रिमाइंडर ke liye login chahiye.

import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../auth/AuthProvider";
import { createSchedule } from "../api/schedules";
import { useFeatureOn } from "../lib/features";
import {
  calcDiscount,
  calcGst,
  calcMargin,
  PLUGINS,
  readEnabled,
  writeEnabled,
  type PluginId,
} from "../lib/plugins";
import "./PluginsPage.css";

function num(v: string): number {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
}

function toLocalInput(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function GstTool() {
  const [amount, setAmount] = useState("1000");
  const [rate, setRate] = useState("18");
  const [mode, setMode] = useState<"add" | "remove">("add");
  const r = calcGst(num(amount), num(rate), mode);
  return (
    <div className="pl-body">
      <div className="pl-row">
        <label className="pl-label">रकम (₹)
          <input inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} />
        </label>
        <label className="pl-label">GST दर
          <select value={rate} onChange={(e) => setRate(e.target.value)}>
            {["5", "12", "18", "28"].map((x) => <option key={x} value={x}>{x}%</option>)}
          </select>
        </label>
      </div>
      <div className="pl-seg" role="group" aria-label="कैसे गिनें">
        <button type="button" aria-pressed={mode === "add"} className={mode === "add" ? "on" : ""} onClick={() => setMode("add")}>टैक्स जोड़ें</button>
        <button type="button" aria-pressed={mode === "remove"} className={mode === "remove" ? "on" : ""} onClick={() => setMode("remove")}>टैक्स निकालें</button>
      </div>
      <dl className="pl-result">
        <dt>बिना टैक्स</dt><dd>₹{r.base}</dd>
        <dt>GST</dt><dd>₹{r.tax}</dd>
        <dt>CGST / SGST</dt><dd>₹{r.cgst} / ₹{r.sgst}</dd>
        <dt>कुल</dt><dd><strong>₹{r.total}</strong></dd>
      </dl>
    </div>
  );
}

function MarginTool() {
  const [cost, setCost] = useState("80");
  const [sell, setSell] = useState("100");
  const [price, setPrice] = useState("250");
  const [off, setOff] = useState("10");
  const m = calcMargin(num(cost), num(sell));
  const d = calcDiscount(num(price), num(off));
  return (
    <div className="pl-body">
      <div className="pl-row">
        <label className="pl-label">खरीद का दाम (₹)
          <input inputMode="decimal" value={cost} onChange={(e) => setCost(e.target.value)} />
        </label>
        <label className="pl-label">बिक्री का दाम (₹)
          <input inputMode="decimal" value={sell} onChange={(e) => setSell(e.target.value)} />
        </label>
      </div>
      <dl className="pl-result">
        <dt>मुनाफ़ा</dt><dd>₹{m.profit}</dd>
        <dt>मार्जिन</dt><dd>{m.marginPct}%</dd>
      </dl>
      <hr className="pl-hr" />
      <div className="pl-row">
        <label className="pl-label">सामान का दाम (₹)
          <input inputMode="decimal" value={price} onChange={(e) => setPrice(e.target.value)} />
        </label>
        <label className="pl-label">छूट (%)
          <input inputMode="decimal" value={off} onChange={(e) => setOff(e.target.value)} />
        </label>
      </div>
      <dl className="pl-result">
        <dt>छूट के बाद</dt><dd>₹{d.final}</dd>
        <dt>बचत</dt><dd>₹{d.saved}</dd>
      </dl>
    </div>
  );
}

function ReminderTool() {
  const { status, getAccessToken } = useAuth();
  const [text, setText] = useState("");
  const [when, setWhen] = useState(() => toLocalInput(new Date(Date.now() + 60 * 60 * 1000)));
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  if (status !== "signed_in") {
    return <p className="pl-note">रिमाइंडर के लिए पहले <Link to="/login">लॉग-इन</Link> करें।</p>;
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    const t = text.trim();
    if (t.length === 0) {
      setMsg("याद दिलाने वाली बात लिखें।");
      return;
    }
    const runAt = new Date(when);
    if (Number.isNaN(runAt.getTime())) {
      setMsg("समय सही नहीं है।");
      return;
    }
    setBusy(true);
    setMsg(null);
    try {
      const token = await getAccessToken();
      if (!token) throw new Error("पहले लॉग-इन करें।");
      await createSchedule(token, `इस बात की छोटी याद दिलाने वाली लाइन लिखें: ${t}`, runAt);
      setText("");
      setMsg("रिमाइंडर लग गया। समय आने पर चैट में दिखेगा।");
    } catch (err) {
      setMsg(err instanceof Error ? err.message : "कुछ गड़बड़ हो गई।");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="pl-body" onSubmit={onSubmit}>
      <label className="pl-label">क्या याद दिलाएँ
        <input value={text} maxLength={300} onChange={(e) => setText(e.target.value)} placeholder="जैसे: सप्लायर को फ़ोन करना" />
      </label>
      <label className="pl-label">कब
        <input type="datetime-local" value={when} onChange={(e) => setWhen(e.target.value)} />
      </label>
      <button type="submit" className="pl-primary" disabled={busy}>{busy ? "लगा रहे हैं…" : "रिमाइंडर लगाएँ"}</button>
      {msg && <p className="pl-note" role="status">{msg}</p>}
    </form>
  );
}

export function PluginsPage() {
  const scheduleOn = useFeatureOn("schedule");
  const [enabled, setEnabled] = useState<Record<PluginId, boolean>>(() => readEnabled());
  const [open, setOpen] = useState<PluginId | null>(null);

  function toggle(id: PluginId) {
    const next = { ...enabled, [id]: !enabled[id] };
    setEnabled(next);
    writeEnabled(next);
    if (!next[id] && open === id) setOpen(null);
  }

  return (
    <main className="pl">
      <header className="pl-head">
        <Link to="/chat" className="pl-back">← चैट</Link>
        <h1>प्लगइन्स</h1>
      </header>
      <p className="pl-sub">चैट के बाहर भी चलने वाले छोटे टूल। इन्हें चालू या बंद करें।</p>

      <ul className="pl-list">
        {PLUGINS.map((p) => {
          const on = enabled[p.id];
          const isOpen = open === p.id;
          const hidden = p.id === "reminder" && !scheduleOn;
          if (hidden) return null;
          return (
            <li key={p.id} className="pl-card">
              <div className="pl-card-top">
                <button
                  type="button"
                  className="pl-title"
                  onClick={() => on && setOpen(isOpen ? null : p.id)}
                  aria-expanded={isOpen}
                  disabled={!on}
                >
                  <span>{p.title}</span>
                  <small>{p.hint}</small>
                </button>
                <button
                  type="button"
                  role="switch"
                  aria-checked={on}
                  aria-label={`${p.title} चालू या बंद`}
                  className={on ? "pl-switch on" : "pl-switch"}
                  onClick={() => toggle(p.id)}
                >
                  <span />
                </button>
              </div>
              {on && <p className="pl-example">उदाहरण: {p.example}</p>}
              {on && isOpen && p.id === "gst" && <GstTool />}
              {on && isOpen && p.id === "margin" && <MarginTool />}
              {on && isOpen && p.id === "reminder" && <ReminderTool />}
              {on && isOpen && p.id === "notes" && (
                <div className="pl-body">
                  <Link to="/notebook" className="pl-primary pl-link">नोट्स खोलें</Link>
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </main>
  );
}
