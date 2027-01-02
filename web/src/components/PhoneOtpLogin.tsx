// Sthamly AI web: mobile number par 6 ankon ka OTP (WhatsApp ya SMS). Google ya email na chale to ye fallback hai.
// OTP bhejne ke baad 45 second tak dobara nahi bhejte.

import { useEffect, useState, type FormEvent } from "react";
import { useAuth } from "../auth/AuthProvider";

const RESEND_SECONDS = 45;

type Step = "phone" | "code";

export function PhoneOtpLogin({ onBack }: { onBack: () => void }) {
  const { signInWithPhone, verifyPhoneOtp } = useAuth();

  const [step, setStep] = useState<Step>("phone");
  const [phone, setPhone] = useState("");
  const [e164, setE164] = useState<string | null>(null);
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
      const normalized = await signInWithPhone(phone);
      setE164(normalized);
      setStep("code");
      setCode("");
      setCooldown(RESEND_SECONDS);
      setInfo("6-digit code WhatsApp ya SMS par bhej diya gaya hai.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Code nahi bheja ja saka. Thodi der baad try karein.");
    } finally {
      setBusy(false);
    }
  }

  async function handlePhone(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    if (busy) return;
    await sendCode();
  }

  async function handleCode(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    if (busy || e164 === null) return;
    setBusy(true);
    setError(null);
    setInfo(null);
    try {
      // Safal hone par session ban jaata hai, aur route guard agle kadam par le jaata hai.
      await verifyPhoneOtp(e164, code);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Code sahi nahi hai.");
      setBusy(false);
    }
  }

  async function handleResend(): Promise<void> {
    if (busy || cooldown > 0) return;
    await sendCode();
  }

  if (step === "phone") {
    return (
      <form className="auth-form auth-email-form" onSubmit={(e) => void handlePhone(e)} noValidate>
        <label className="auth-field">
          <span>Mobile number (10 digits)</span>
          <input
            type="tel"
            name="phone"
            autoComplete="tel-national"
            inputMode="tel"
            required
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            disabled={busy}
          />
        </label>

        {error && (
          <p className="auth-error" role="alert">
            {error}
          </p>
        )}

        <button type="submit" className="auth-submit" disabled={busy || phone.replace(/\D/g, "").length < 10}>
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
      <p className="auth-note">{e164}</p>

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
            setStep("phone");
            setError(null);
            setInfo(null);
          }}
          disabled={busy}
        >
          Change number
        </button>
      </p>
    </form>
  );
}
