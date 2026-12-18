// Sthamly AI web: Enterprise "Contact sales" form (/contact-sales). Lead worker ke /api/contact-sales mein jaati hai.
import { useState, type FormEvent } from "react";
import { API_BASE } from "../lib/apiBase";
import "./TeamPage.css";

export function ContactSalesPage() {
  const [name, setName] = useState("");
  const [company, setCompany] = useState("");
  const [email, setEmail] = useState("");
  const [teamSize, setTeamSize] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  async function onSubmit(e: FormEvent<HTMLFormElement>): Promise<void> {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`${API_BASE}/api/contact-sales`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, company, email, team_size: teamSize, message }),
      });
      if (!res.ok) {
        const data = (await res.json().catch(() => null)) as { error?: { message?: string } } | null;
        throw new Error(data?.error?.message ?? "भेजा नहीं जा सका। दोबारा कोशिश करें।");
      }
      setDone(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "कुछ गड़बड़ हो गई।");
    } finally {
      setBusy(false);
    }
  }

  if (done) {
    return (
      <main className="team-page">
        <h1>धन्यवाद!</h1>
        <p>आपकी जानकारी मिल गई है। हमारी टीम जल्द ही ईमेल से संपर्क करेगी।</p>
      </main>
    );
  }

  return (
    <main className="team-page">
      <h1>Enterprise के लिए बात करें</h1>
      <p className="team-muted">25+ सीट वाली टीमों के लिए। जानकारी भरें, हम आपसे संपर्क करेंगे।</p>
      <form className="team-card" onSubmit={onSubmit}>
        <label htmlFor="cs-name">नाम *</label>
        <input id="cs-name" required maxLength={120} value={name} onChange={(e) => setName(e.target.value)} disabled={busy} />
        <label htmlFor="cs-company">कंपनी</label>
        <input id="cs-company" maxLength={160} value={company} onChange={(e) => setCompany(e.target.value)} disabled={busy} />
        <label htmlFor="cs-email">ईमेल *</label>
        <input id="cs-email" type="email" required maxLength={254} value={email} onChange={(e) => setEmail(e.target.value)} disabled={busy} />
        <label htmlFor="cs-size">टीम का आकार</label>
        <input id="cs-size" maxLength={40} value={teamSize} onChange={(e) => setTeamSize(e.target.value)} placeholder="जैसे 30 सीट" disabled={busy} />
        <label htmlFor="cs-msg">संदेश</label>
        <textarea id="cs-msg" maxLength={2000} rows={4} value={message} onChange={(e) => setMessage(e.target.value)} disabled={busy} />
        <button type="submit" disabled={busy}>भेजें</button>
      </form>
      {error ? <p className="team-error" role="alert">{error}</p> : null}
    </main>
  );
}
