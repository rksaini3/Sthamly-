// Sthamly AI web: "पासवर्ड भूल गए" वाले ईमेल लिंक से खुलने वाला पेज. यहाँ नया पासवर्ड सेव होता है।
import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../auth/AuthProvider";
import "../styles/login-method.css";

export function ResetPasswordPage() {
  const { status, updatePassword } = useAuth();
  const navigate = useNavigate();

  const [password, setPassword] = useState("");
  const [again, setAgain] = useState("");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    if (busy) return;
    if (password !== again) {
      setError("दोनों पासवर्ड एक जैसे नहीं हैं।");
      return;
    }

    setBusy(true);
    setError(null);
    try {
      await updatePassword(password);
      setDone(true);
      window.setTimeout(() => navigate("/chat", { replace: true }), 1500);
    } catch (err) {
      setError(err instanceof Error ? err.message : "कुछ गड़बड़ हो गई। दोबारा कोशिश करें।");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="auth-page">
      <section className="auth-card" aria-labelledby="reset-title">
        <h1 id="reset-title" className="auth-title">
          Sthamly
        </h1>
        <p className="auth-subtitle">नया पासवर्ड बनाएँ</p>

        {status === "signed_out" && !done ? (
          <div className="auth-info" role="status">
            <p>यह लिंक खत्म हो गया है या पहले ही इस्तेमाल हो चुका है।</p>
            <p>
              <Link to="/login" className="auth-link">लॉग-इन पेज पर जाएँ</Link> और वहाँ से फिर से रीसेट लिंक मँगवाएँ।
            </p>
          </div>
        ) : done ? (
          <p className="auth-info" role="status">
            पासवर्ड बदल गया है। आपको चैट पर ले जा रहे हैं…
          </p>
        ) : (
          <form className="auth-form auth-email-form" onSubmit={handleSubmit} noValidate>
            <label className="auth-field">
              <span>नया पासवर्ड</span>
              <input
                type={show ? "text" : "password"}
                autoComplete="new-password"
                minLength={8}
                maxLength={72}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={busy}
              />
            </label>
            <label className="auth-field">
              <span>नया पासवर्ड फिर से लिखें</span>
              <input
                type={show ? "text" : "password"}
                autoComplete="new-password"
                minLength={8}
                maxLength={72}
                required
                value={again}
                onChange={(e) => setAgain(e.target.value)}
                disabled={busy}
              />
            </label>
            <label className="auth-check">
              <input type="checkbox" checked={show} onChange={(e) => setShow(e.target.checked)} />
              <span>पासवर्ड दिखाएँ</span>
            </label>
            <p className="auth-hint">पासवर्ड कम से कम 8 अक्षर का हो।</p>
            {error && (
              <p className="auth-error" role="alert">
                {error}
              </p>
            )}
            <button type="submit" className="auth-submit" disabled={busy}>
              {busy ? "कृपया प्रतीक्षा करें…" : "पासवर्ड सेव करें"}
            </button>
          </form>
        )}
      </section>
    </main>
  );
}
