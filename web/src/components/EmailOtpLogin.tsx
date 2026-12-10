// Sthamly AI web: email par 6 ankon ka code. Password nahi. Naya email ho to khata apne-aap ban jaata hai.
// Code bhejne ke baad 45 second tak dobara nahi bhejte.

import { useEffect, useState, type FormEvent } from "react";
import { useAuth } from "../auth/AuthProvider";

const RESEND_SECONDS = 45;

type Step = "email" | "code";

export function EmailOtpLogin({ onBack }: { onBack: () => void }) {
  const { signInWithEmailOtp, verifyEmailOtp } = useAuth();

  const [step, setStep] = useState<Step>("email");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    if (cooldown <= 0) return;
    const id = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(id);
  }, [cooldown]);

  async function sendCode(): Promise<void> {
    setBusy(true);
    setError(null);
    setInfo(null);
    try {
      await signInWithEmailOtp(email);
      setStep("code");
      setCode("");
      setCooldown(RESEND_SECONDS);
      setInfo("6 अंकों का कोड आपके ईमेल पर भेज दिया गया है। इनबॉक्स और स्पैम दोनों देखें।");
    } catch (err) {
      setError(err instanceof Error ? err.message : "कोड नहीं भेजा जा सका।");
    } finally {
      setBusy(false);
    }
  }

  async function handleEmail(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    if (busy) return;
    await sendCode();
  }

  async function handleCode(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError(null);
    setInfo(null);
    try {
      // Safal hone par session ban jaata hai, aur route guard agle kadam par le jaata hai.
      await verifyEmailOtp(email, code);
    } catch (err) {
      setError(err instanceof Error ? err.message : "कोड सही नहीं है।");
      setBusy(false);
    }
  }

  async function handleResend(): Promise<void> {
    if (busy || cooldown > 0) return;
    await sendCode();
  }

  if (step === "email") {
    return (
      <form className="auth-form auth-email-form" onSubmit={(e) => void handleEmail(e)} noValidate>
        <label className="auth-field">
          <span>ईमेल</span>
          <input
            type="email"
            name="email"
            autoComplete="email"
            inputMode="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            disabled={busy}
          />
        </label>

        {error && (
          <p className="auth-error" role="alert">
            {error}
          </p>
        )}

        <button type="submit" className="auth-submit" disabled={busy || !email.trim()}>
          {busy ? "भेजा जा रहा है…" : "कोड भेजें"}
        </button>

        <p className="auth-switch auth-note">
          <button type="button" className="auth-link" onClick={onBack} disabled={busy}>
            वापस जाएँ
          </button>
        </p>
      </form>
    );
  }

  return (
    <form className="auth-form auth-email-form" onSubmit={(e) => void handleCode(e)} noValidate>
      <p className="auth-note">{email}</p>

      <label className="auth-field">
        <span>6 अंकों का कोड</span>
        <input
          type="text"
          name="otp"
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={8}
          value={code}
          onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
          disabled={busy}
        />
      </label>

      {info && (
        <p className="auth-info" role="status">
          {info}
        </p>
      )}
      {error && (
        <p className="auth-error" role="alert">
          {error}
        </p>
      )}

      <button type="submit" className="auth-submit" disabled={busy || code.length < 4}>
        {busy ? "जाँच हो रही है…" : "लॉग-इन करें"}
      </button>

      <p className="auth-switch auth-note">
        <button type="button" className="auth-link" onClick={() => void handleResend()} disabled={busy || cooldown > 0}>
          {cooldown > 0 ? `फिर से भेजें (${cooldown}s)` : "कोड फिर से भेजें"}
        </button>
        {" · "}
        <button
          type="button"
          className="auth-link"
          onClick={() => {
            setStep("email");
            setError(null);
            setInfo(null);
          }}
          disabled={busy}
        >
          ईमेल बदलें
        </button>
      </p>
    </form>
  );
}
