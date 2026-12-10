// Sthamly AI web: pehli baar login ke baad ek baar mobile number pakka karna. Jis khate ka phone pakka hai, use ye nahi dikhta.
// Number par WhatsApp/SMS OTP jaata hai. Safal hone par phone session mein aa jaata hai.

import { useState, type FormEvent } from "react";
import { useAuth } from "../auth/AuthProvider";
import { claimReferral, clearRefCode, readRefCode } from "../api/billing";

export function PhoneVerifyGate({ onLater }: { onLater?: () => void }) {
  const { linkPhone, verifyLinkedPhone, signOut, getAccessToken } = useAuth();

  const [phone, setPhone] = useState("");
  const [e164, setE164] = useState<string | null>(null);
  const [otp, setOtp] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  async function handlePhone(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError(null);
    setInfo(null);
    try {
      const normalized = await linkPhone(phone);
      setE164(normalized);
      setOtp("");
      setInfo("OTP भेज दिया गया है। WhatsApp या SMS देखें।");
    } catch (err) {
      setError(err instanceof Error ? err.message : "OTP नहीं भेजा जा सका।");
    } finally {
      setBusy(false);
    }
  }

  // Phone pakka hone ke baad, agar invite link se aaye the to inaam ek baar claim hota hai. Fail hone par login nahi rukta.
  async function claimStoredReferral(): Promise<void> {
    const code = readRefCode();
    if (!code) return;
    try {
      const token = await getAccessToken();
      if (token) await claimReferral(token, code);
    } catch {
      // Inaam baad mein bhi mil sakta hai, abhi kuch nahi.
    } finally {
      clearRefCode();
    }
  }

  async function handleOtp(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    if (busy || !e164) return;
    setBusy(true);
    setError(null);
    try {
      // Safal hone par user phoneVerified ho jaata hai, aur ye screen apne-aap hat jaati hai.
      await verifyLinkedPhone(e164, otp);
      await claimStoredReferral();
    } catch (err) {
      setError(err instanceof Error ? err.message : "OTP सही नहीं है।");
      setBusy(false);
    }
  }

  return (
    <main className="auth-page">
      <section className="auth-card" aria-labelledby="gate-title">
        <h1 id="gate-title" className="auth-title">
          मोबाइल नंबर जोड़ें
        </h1>
        <p className="auth-subtitle">यह सिर्फ़ एक बार करना है। इसके बाद अगली बार सीधे चैट खुलेगी।</p>

        {!e164 ? (
          <form className="auth-form auth-email-form" onSubmit={(e) => void handlePhone(e)} noValidate>
            <label className="auth-field">
              <span>मोबाइल नंबर</span>
              <input
                type="tel"
                name="phone"
                autoComplete="tel"
                inputMode="tel"
                placeholder="10 अंकों का नंबर"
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
              {busy ? "भेजा जा रहा है…" : "OTP भेजें"}
            </button>
          </form>
        ) : (
          <form className="auth-form auth-email-form" onSubmit={(e) => void handleOtp(e)} noValidate>
            <label className="auth-field">
              <span>OTP</span>
              <input
                type="text"
                name="otp"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={8}
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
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
            <button type="submit" className="auth-submit" disabled={busy || otp.length < 4}>
              {busy ? "जाँच हो रही है…" : "नंबर पक्का करें"}
            </button>
          </form>
        )}

        {onLater && (
          <p className="auth-switch auth-note">
            <button type="button" className="auth-link" onClick={onLater} disabled={busy}>
              बाद में करें
            </button>
          </p>
        )}

        <p className="auth-switch auth-note">
          <button type="button" className="auth-link" onClick={() => void signOut()} disabled={busy}>
            दूसरे खाते से लॉग-इन करें
          </button>
        </p>
      </section>
    </main>
  );
}
