// Sthamly AI web: Sthamly Partner (Expert) page. Ek hi jagah: pehli baar register, phir manzoori ka intezaar,
// aur manzoori ke baad inbox (₹49 ke tickets) aur wallet. Phase 1: sirf teen kaam: sahi maanein, sudhaar likhein, payout maangein.

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../auth/AuthProvider";
import {
  CATEGORY_LABEL,
  expertMe,
  paiseToRupees,
  registerExpert,
  requestPayout,
  respondToTicket,
  type ExpertCategory,
  type ExpertMe,
  uploadCertificate,
} from "../api/verification";
import "./PartnerPage.css";

const MIN_PAYOUT = 50000;
const CATEGORIES: ExpertCategory[] = ["legal", "finance", "education", "business"];

function TimeLeft({ iso }: { iso: string }) {
  const mins = Math.max(0, Math.round((Date.parse(iso) - Date.now()) / 60000));
  return <span>{mins > 0 ? `${mins} मिनट बाकी` : "समय निकल गया"}</span>;
}

export function PartnerPage() {
  const { status, getAccessToken } = useAuth();
  const [data, setData] = useState<ExpertMe | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // Form: registration
  const [name, setName] = useState("");
  const [category, setCategory] = useState<ExpertCategory>("legal");
  const [years, setYears] = useState("");
  const [bio, setBio] = useState("");
  const [upi, setUpi] = useState("");

  // Dashboard ka tab (sirf approved partner ke liye)
  const [tab, setTab] = useState<"inbox" | "earnings" | "profile">("inbox");
  // Approved nahi: hamesha profile tab (form / status / certificate) dikhe.
  const approved = data?.expert?.is_approved === true;
  const activeTab = approved ? tab : "profile";

  // Inbox: har ticket ka faisla alag state mein
  const [verdicts, setVerdicts] = useState<Record<string, { verdict: "correct" | "corrected"; note: string }>>({});

  const load = useCallback(async () => {
    try {
      const token = await getAccessToken();
      if (!token) return;
      setData(await expertMe(token));
      setLoadError(null);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : "जानकारी नहीं आ पाई।");
    }
  }, [getAccessToken]);

  useEffect(() => {
    if (status === "signed_in") void load();
  }, [status, load]);

  async function run(action: () => Promise<void>): Promise<void> {
    setBusy(true);
    setNotice(null);
    try {
      await action();
    } catch (err) {
      setNotice(err instanceof Error ? err.message : "कुछ गड़बड़ हो गई।");
    } finally {
      setBusy(false);
    }
  }

  async function onRegister(e: FormEvent<HTMLFormElement>): Promise<void> {
    e.preventDefault();
    await run(async () => {
      const token = await getAccessToken();
      if (!token) throw new Error("पहले लॉग-इन करें।");
      await registerExpert(token, {
        name: name.trim(),
        category,
        experience_years: Number(years),
        bio: bio.trim(),
        upi_id: upi.trim(),
      });
      await load();
    });
  }

  async function onRespond(ticketId: string): Promise<void> {
    const v = verdicts[ticketId];
    if (!v) {
      setNotice("पहले चुनें: सही है या सुधार चाहिए।");
      return;
    }
    if (v.verdict === "corrected" && v.note.trim().length < 5) {
      setNotice("सुधार में कम से कम थोड़ा लिखें।");
      return;
    }
    await run(async () => {
      const token = await getAccessToken();
      if (!token) throw new Error("पहले लॉग-इन करें।");
      await respondToTicket(token, ticketId, { verdict: v.verdict, note: v.note.trim() || undefined });
      setVerdicts((m) => {
        const copy = { ...m };
        delete copy[ticketId];
        return copy;
      });
      setNotice("जवाब भेज दिया गया। ₹35 आपके wallet में जुड़ गए।");
      await load();
    });
  }

  async function onCertificate(file: File | null, input: HTMLInputElement): Promise<void> {
    if (!file) return;
    await run(async () => {
      const token = await getAccessToken();
      if (!token) throw new Error("पहले लॉग-इन करें।");
      await uploadCertificate(token, file);
      setNotice("प्रमाण-पत्र जमा हो गया। admin जाँचेगा।");
    });
    input.value = "";
  }

  async function onPayout(): Promise<void> {
    await run(async () => {
      const token = await getAccessToken();
      if (!token) throw new Error("पहले लॉग-इन करें।");
      const res = await requestPayout(token);
      setNotice(`${paiseToRupees(res.amount_paise)} का payout माँगा गया। मंज़ूरी के बाद आपके UPI पर जाएगा।`);
      await load();
    });
  }

  if (status !== "signed_in") {
    return (
      <div className="pt-page">
        <h1>Partner</h1>
        <p>पार्टनर बनने या अपना dashboard देखने के लिए पहले लॉग-इन करें।</p>
        <Link to="/login" className="pt-btn">लॉग-इन करें</Link>
      </div>
    );
  }

  return (
    <div className="pt-page">
      <header className="pt-head">
        <Link to="/chat" className="pt-back">← चैट पर वापस</Link>
        <h1>Partner</h1>
        <p className="pt-sub">वकील, CA, मेंटर या बिज़नेस कंसल्टेंट: AI के जवाब को असली अनुभव से जाँचें।</p>
      </header>

      {loadError && <p className="pt-error" role="alert">{loadError}</p>}
      {notice && <p className="pt-notice" role="status">{notice}</p>}

      {data === null && !loadError && <p>लोड हो रहा है…</p>}

      {data !== null && data.expert !== null && activeTab === "profile" && (
        <section className="pt-card" aria-labelledby="pt-cert">
          <h2 id="pt-cert">प्रमाण-पत्र (ID / Certificate)</h2>
          <p className="pt-note">JPG, PNG या PDF, 5 MB तक। यह सिर्फ़ admin देखेगा, सार्वजनिक नहीं होगा।</p>
          <input
            type="file"
            accept="image/jpeg,image/png,application/pdf"
            disabled={busy}
            onChange={(e) => void onCertificate(e.target.files?.[0] ?? null, e.target)}
          />
        </section>
      )}

      {data !== null && data.expert === null && activeTab === "profile" && (
        <section className="pt-card" aria-labelledby="pt-join">
          <h2 id="pt-join">प्रोफ़ाइल बनाएँ</h2>
          <form className="pt-form" onSubmit={(e) => void onRegister(e)} noValidate>
            <label className="pt-field">
              <span>पूरा नाम</span>
              <input value={name} onChange={(e) => setName(e.target.value)} maxLength={80} required disabled={busy} />
            </label>
            <label className="pt-field">
              <span>क्षेत्र</span>
              <select value={category} onChange={(e) => setCategory(e.target.value as ExpertCategory)} disabled={busy}>
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>{CATEGORY_LABEL[c]}</option>
                ))}
              </select>
            </label>
            <label className="pt-field">
              <span>अनुभव (साल)</span>
              <input type="number" min={0} max={60} inputMode="numeric" value={years} onChange={(e) => setYears(e.target.value)} required disabled={busy} />
            </label>
            <label className="pt-field">
              <span>छोटा परिचय</span>
              <textarea value={bio} onChange={(e) => setBio(e.target.value)} maxLength={400} rows={3} disabled={busy} />
            </label>
            <label className="pt-field">
              <span>UPI ID (payout के लिए)</span>
              <input value={upi} onChange={(e) => setUpi(e.target.value)} maxLength={80} required disabled={busy} />
            </label>
            <p className="pt-note">आपका प्रमाण-पत्र (ID / certificate) admin बाद में देखेगा। आपका profile manzoori ke baad hi dikhega.</p>
            <button type="submit" className="pt-btn" disabled={busy || name.trim().length < 2 || upi.trim().length < 3}>
              {busy ? "भेजा जा रहा है…" : "Partner बनने का आवेदन भेजें"}
            </button>
          </form>
        </section>
      )}

      {data !== null && data.expert !== null && !approved && activeTab === "profile" && (
        <section className="pt-card">
          <h2>मंज़ूरी का इंतज़ार</h2>
          <p>आपका profile ({data.expert.name}) admin की जाँच में है। मंज़ूरी के बाद आपके ticket यहीं दिखेंगे।</p>
        </section>
      )}

      {data !== null && (
        <nav className="pt-tabs" aria-label="Dashboard">
          {approved && (
            <>
              <button type="button" className="pt-tab" aria-pressed={activeTab === "inbox"} onClick={() => setTab("inbox")}>
                इनबॉक्स ({data.inbox.length})
              </button>
              <button type="button" className="pt-tab" aria-pressed={activeTab === "earnings"} onClick={() => setTab("earnings")}>
                कमाई और payout
              </button>
            </>
          )}
          <button type="button" className="pt-tab" aria-pressed={activeTab === "profile"} onClick={() => setTab("profile")}>
            प्रोफ़ाइल
          </button>
        </nav>
      )}

      {data !== null && data.expert !== null && approved && (
        <>
          <div className="pt-stats" aria-label="आपका सार">
            <StatCard label="आज के जवाब" value={String(data.stats?.answered_today ?? 0)} />
            <StatCard label="कुल जवाब" value={String(data.stats?.answered_total ?? 0)} />
            <StatCard label="कुल कमाई" value={paiseToRupees(data.stats?.earned_total_paise ?? 0)} />
            <StatCard label="रेटिंग" value={data.expert.rating !== null ? `⭐ ${data.expert.rating} (${data.expert.rating_count})` : "अभी नहीं"} />
          </div>


          {activeTab === "profile" && (
            <section className="pt-card" aria-labelledby="pt-details">
              <h2 id="pt-details">आपकी प्रोफ़ाइल</h2>
              <dl className="pt-details">
                <dt>नाम</dt><dd>{data.expert.name}</dd>
                <dt>क्षेत्र</dt><dd>{CATEGORY_LABEL[data.expert.category]}</dd>
                <dt>अनुभव</dt><dd>{data.expert.experience_years} साल</dd>
                <dt>UPI</dt><dd>{data.expert.upi_id}</dd>
                <dt>स्थिति</dt><dd>{data.expert.is_active ? "सक्रिय" : "बंद"}</dd>
              </dl>
              {data.expert.bio && <p className="pt-note">{data.expert.bio}</p>}
            </section>
          )}

          {activeTab === "earnings" && <section className="pt-card" aria-labelledby="pt-wallet">
            <h2 id="pt-wallet">आपका wallet</h2>
            <p className="pt-balance">{paiseToRupees(data.balance_paise)}</p>
            <p className="pt-note">हर ticket पर ₹35। ₹{MIN_PAYOUT / 100} होने पर payout माँग सकते हैं।</p>
            <button type="button" className="pt-btn" disabled={busy || data.balance_paise < MIN_PAYOUT} onClick={() => void onPayout()}>
              Payout माँगें
            </button>
            {data.payouts.length > 0 && (
              <ul className="pt-list">
                {data.payouts.map((p) => (
                  <li key={p.id}>
                    {paiseToRupees(p.amount_paise)} · {p.status === "requested" ? "मंज़ूरी बाकी" : p.status === "paid" ? "भेज दिया गया" : "रद्द"}
                  </li>
                ))}
              </ul>
            )}
          </section>}

          {activeTab === "inbox" && <section className="pt-card" aria-labelledby="pt-inbox">
            <h2 id="pt-inbox">Ticket inbox ({data.inbox.length})</h2>
            {data.inbox.length === 0 && <p className="pt-note">अभी कोई ticket नहीं है।</p>}
            {data.inbox.map((t) => {
              const v = verdicts[t.id];
              return (
                <article key={t.id} className="pt-ticket">
                  <p className="pt-deadline">समय: <TimeLeft iso={t.deadline_at} /></p>
                  <p><strong>सवाल:</strong> {t.question}</p>
                  <details>
                    <summary>AI का जवाब देखें</summary>
                    <p className="pt-ai">{t.ai_answer}</p>
                  </details>
                  <fieldset className="pt-verdict" disabled={busy}>
                    <legend>आपका फ़ैसला</legend>
                    <label>
                      <input
                        type="radio"
                        name={`v-${t.id}`}
                        checked={v?.verdict === "correct"}
                        onChange={() => setVerdicts((m) => ({ ...m, [t.id]: { verdict: "correct", note: "" } }))}
                      />
                      सही है ✅
                    </label>
                    <label>
                      <input
                        type="radio"
                        name={`v-${t.id}`}
                        checked={v?.verdict === "corrected"}
                        onChange={() => setVerdicts((m) => ({ ...m, [t.id]: { verdict: "corrected", note: m[t.id]?.note ?? "" } }))}
                      />
                      सुधार चाहिए ✏️
                    </label>
                    {v?.verdict === "corrected" && (
                      <textarea
                        className="pt-correction"
                        rows={3}
                        maxLength={1000}
                        placeholder="AI से क्या छूट गया या गलत है? 1-2 लाइन"
                        value={v.note}
                        onChange={(e) => setVerdicts((m) => ({ ...m, [t.id]: { verdict: "corrected", note: e.target.value } }))}
                      />
                    )}
                  </fieldset>
                  <button type="button" className="pt-btn" disabled={busy || !v} onClick={() => void onRespond(t.id)}>
                    जवाब भेजें
                  </button>
                </article>
              );
            })}
          </section>}
        </>
      )}
    </div>
  );
}

function StatCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="pt-stat">
      <span className="pt-stat-label">{label}</span>
      <strong className="pt-stat-value">{value}</strong>
    </div>
  );
}
