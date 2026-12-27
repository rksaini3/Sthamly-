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
      setInfo("A 6-digit code has been sent to your email. Check your inbox and spam folder.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not send the code. Please try again.");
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
      setError(err instanceof Error ? err.message : "The code is not correct.");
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
          <span>Email</span>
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
          {busy ? "Sending…" : "Send code"}
        </button>

        <p className="auth-switch auth-note">
          <button type="button" className="auth-link" onClick={onBack} disabled={busy}>
            Go back
          </button>
        </p>
      </form>
    );
  }

  return (
    <form className="auth-form auth-email-form" onSubmit={(e) => void handleCode(e)} noValidate>
      <p className="auth-note">{email}</p>

      <label className="auth-field">
        <span>6-digit code</span>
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
        {busy ? "Checking…" : "Log in"}
      </button>

      <p className="auth-switch auth-note">
        <button type="button" className="auth-link" onClick={() => void handleResend()} disabled={busy || cooldown > 0}>
          {cooldown > 0 ? `Resend in ${cooldown}s` : "Resend code"}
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
          Change email
        </button>
      </p>
    </form>
  );
}
