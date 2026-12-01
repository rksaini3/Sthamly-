// Sthamly AI web: login aur signup page.
// Mukhya raasta: WhatsApp par OTP (phone). Naya number ho to khata apne-aap ban jaata hai, alag signup ki zaroorat nahi.
// Backup: Google, aur email+password (neeche, chhote hisse mein). Email par signup aur login ek hi form mein hain.
// Errors AuthProvider se Hindi mein aate hain. Raw error yahan nahi dikhta.

import { useState, type FormEvent } from "react";
import { AuthFlowError, useAuth } from "../auth/AuthProvider";
import { PhoneOtpForm } from "../components/PhoneOtpForm";
import { PolicyLinks } from "../components/PolicyLinks";
import "../styles/login-method.css";

type Mode = "login" | "signup";

const CONFIRM_MESSAGE =
  "ईमेल पर भेजा गया लिंक खोलकर अपना खाता कन्फर्म करें, फिर लॉग-इन करें।";

// Google ka official "G" logo (inline SVG, koi external image nahi).
function GoogleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
      <path
        fill="#FFC107"
        d="M43.611 20.083H42V20H24v8h11.303c-1.649 4.657-6.080 8-11.303 8-6.627 0-12-5.373-12-12s5.373-12 12-12c3.059 0 5.842 1.154 7.961 3.039l5.657-5.657C34.046 6.053 29.268 4 24 4 12.955 4 4 12.955 4 24s8.955 20 20 20 20-8.955 20-20c0-1.341-.138-2.650-.389-3.917z"
      />
      <path
        fill="#FF3D00"
        d="M6.306 14.691l6.571 4.819C14.655 15.108 18.961 12 24 12c3.059 0 5.842 1.154 7.961 3.039l5.657-5.657C34.046 6.053 29.268 4 24 4 16.318 4 9.656 8.337 6.306 14.691z"
      />
      <path
        fill="#4CAF50"
        d="M24 44c5.166 0 9.860-1.977 13.409-5.192l-6.190-5.238C29.211 35.091 26.715 36 24 36c-5.202 0-9.619-3.317-11.283-7.946l-6.522 5.025C9.505 39.556 16.227 44 24 44z"
      />
      <path
        fill="#1976D2"
        d="M43.611 20.083H42V20H24v8h11.303c-.792 2.237-2.231 4.166-4.087 5.571l.003-.002 6.190 5.238C36.971 39.205 44 34 44 24c0-1.341-.138-2.650-.389-3.917z"
      />
    </svg>
  );
}

export function LoginPage() {
  const { signIn, signUp, signInWithGoogle, resendConfirmation, sendPasswordReset, resetPasswordWithCode } = useAuth();

  const [showEmail, setShowEmail] = useState(false);
  const [mode, setMode] = useState<Mode>("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  // Login par email confirm nahi hua: tab "फिर से भेजें" button dikhta hai.
  const [needsConfirm, setNeedsConfirm] = useState(false);
  // "पासवर्ड भूल गए" वाला मोड: सिर्फ़ ईमेल लेकर रीसेट लिंक भेजता है।
  const [forgot, setForgot] = useState(false);
  // Forgot mein: code bhejne ke baad true, phir code aur naya password manga jaata hai.
  const [codeSent, setCodeSent] = useState(false);
  const [code, setCode] = useState("");
  const [newPassword, setNewPassword] = useState("");
  // पासवर्ड दिखाने या छिपाने के लिए।
  const [showPassword, setShowPassword] = useState(false);

  const isSignup = mode === "signup";

  function switchMode(next: Mode): void {
    setMode(next);
    setError(null);
    setInfo(null);
    setNeedsConfirm(false);
  }

  function openEmail(open: boolean): void {
    setShowEmail(open);
    setError(null);
    setInfo(null);
    setNeedsConfirm(false);
  }

  async function handleResend(): Promise<void> {
    if (busy) return;

    setBusy(true);
    setError(null);
    setInfo(null);
    try {
      await resendConfirmation(email);
      setInfo("कन्फर्मेशन ईमेल भेज दिया गया है। इनबॉक्स और स्पैम दोनों देखें, फिर लॉग-इन करें।");
    } catch (err) {
      setError(err instanceof Error ? err.message : "कन्फर्मेशन ईमेल नहीं भेजा जा सका।");
    } finally {
      setBusy(false);
    }
  }

  async function handleForgot(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    if (busy) return;

    setBusy(true);
    setError(null);
    setInfo(null);
    try {
      if (!codeSent) {
        await sendPasswordReset(email);
        setCodeSent(true);
        setInfo("6 अंकों का कोड ईमेल पर भेज दिया गया है। इनबॉक्स और स्पैम दोनों देखें।");
      } else {
        await resetPasswordWithCode(email, code, newPassword);
        setInfo("पासवर्ड बदल गया है। आपको चैट पर ले जा रहे हैं…");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "कुछ गड़बड़ हो गई। दोबारा कोशिश करें।");
    } finally {
      setBusy(false);
    }
  }

  async function handleResendCode(): Promise<void> {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      await sendPasswordReset(email);
      setInfo("नया 6 अंकों का कोड भेज दिया गया है।");
    } catch (err) {
      setError(err instanceof Error ? err.message : "कोड नहीं भेजा जा सका।");
    } finally {
      setBusy(false);
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    if (busy) return;

    setBusy(true);
    setError(null);
    setInfo(null);

    try {
      if (isSignup) {
        const result = await signUp(email, password, name);
        if (result.needsConfirmation) {
          // Email confirm baaki hai: login mode par le jaate hain, message ke saath.
          setPassword("");
          setMode("login");
          setInfo(CONFIRM_MESSAGE);
        }
      } else {
        await signIn(email, password);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "कुछ गड़बड़ हो गई। दोबारा कोशिश करें।");
      setNeedsConfirm(err instanceof AuthFlowError && err.code === "email_not_confirmed");
    } finally {
      setBusy(false);
    }
  }

  async function handleGoogle(): Promise<void> {
    if (busy) return;

    setBusy(true);
    setError(null);
    setInfo(null);

    try {
      // Successful hone par browser Google par redirect hota hai, isliye busy reset nahi karte.
      await signInWithGoogle();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Google से लॉग-इन नहीं हो सका।");
      setBusy(false);
    }
  }

  const title = showEmail
    ? forgot
      ? "पासवर्ड रीसेट करें"
      : isSignup
        ? "ईमेल से नया खाता बनाएँ"
        : "ईमेल से लॉग-इन करें"
    : "WhatsApp पर OTP से लॉग-इन करें";

  return (
    <main className="auth-page">
      <section className="auth-card" aria-labelledby="auth-title">
        <h1 id="auth-title" className="auth-title">
          Sthamly
        </h1>
        <p className="auth-subtitle">{title}</p>

        {!showEmail && (
          <>
            <PhoneOtpForm />
            <p className="auth-switch auth-note">
              नया नंबर है तो खाता अपने-आप बनेगा।
            </p>
          </>
        )}

        <div className="auth-divider auth-backup-divider" role="separator">
          <span>बैकअप तरीका</span>
        </div>

        <div className="auth-form">
          <button
            type="button"
            onClick={() => void handleGoogle()}
            disabled={busy}
            className="auth-google"
            aria-label="Google से लॉग-इन करें"
          >
            <GoogleIcon />
            <span>Google से लॉग-इन करें</span>
          </button>
        </div>

        {!showEmail ? (
          <p className="auth-switch auth-note">
            <button type="button" className="auth-link" onClick={() => openEmail(true)} disabled={busy}>
              ईमेल से लॉग-इन करें
            </button>
          </p>
        ) : (
          <>
            <form className="auth-form auth-email-form" onSubmit={forgot ? handleForgot : handleSubmit} noValidate>
              {isSignup && (
                <label className="auth-field">
                  <span>नाम (वैकल्पिक)</span>
                  <input
                    type="text"
                    name="name"
                    autoComplete="name"
                    maxLength={60}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    disabled={busy}
                  />
                </label>
              )}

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

              {!forgot && (
                <>
                  <label className="auth-field">
                    <span>पासवर्ड</span>
                    <span className="auth-password-row">
                      <input
                        type={showPassword ? "text" : "password"}
                        name="password"
                        autoComplete={isSignup ? "new-password" : "current-password"}
                        minLength={8}
                        maxLength={72}
                        required
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        disabled={busy}
                      />
                      <button
                        type="button"
                        className="auth-toggle"
                        onClick={() => setShowPassword((v) => !v)}
                        aria-label={showPassword ? "पासवर्ड छिपाएँ" : "पासवर्ड दिखाएँ"}
                        aria-pressed={showPassword}
                        disabled={busy}
                      >
                        {showPassword ? "छिपाएँ" : "दिखाएँ"}
                      </button>
                    </span>
                  </label>

                  {!isSignup && (
                    <p className="auth-switch auth-note">
                      <button type="button" className="auth-link" onClick={() => setForgot(true)} disabled={busy}>
                        पासवर्ड भूल गए?
                      </button>
                    </p>
                  )}
                </>
              )}

              {forgot && codeSent && (
                <>
                  <label className="auth-field">
                    <span>6 अंकों का कोड</span>
                    <input
                      type="text"
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      maxLength={6}
                      required
                      value={code}
                      onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
                      disabled={busy}
                    />
                  </label>
                  <label className="auth-field">
                    <span>नया पासवर्ड</span>
                    <input
                      type={showPassword ? "text" : "password"}
                      autoComplete="new-password"
                      minLength={8}
                      maxLength={72}
                      required
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      disabled={busy}
                    />
                  </label>
                  <p className="auth-switch auth-note">
                    <button type="button" className="auth-link" onClick={() => void handleResendCode()} disabled={busy}>
                      कोड फिर से भेजें
                    </button>
                  </p>
                </>
              )}

              {isSignup && <p className="auth-hint">पासवर्ड कम से कम 8 अक्षर का हो।</p>}

              {error && (
                <p className="auth-error" role="alert">
                  {error}
                </p>
              )}
              {needsConfirm && !isSignup && (
                <button
                  type="button"
                  className="auth-link"
                  onClick={() => void handleResend()}
                  disabled={busy || email.trim() === ""}
                >
                  कन्फर्मेशन ईमेल फिर से भेजें
                </button>
              )}
              {info && (
                <p className="auth-info" role="status">
                  {info}
                </p>
              )}

              <button type="submit" className="auth-submit" disabled={busy}>
                {busy ? "कृपया प्रतीक्षा करें…" : forgot ? (codeSent ? "पासवर्ड बदलें" : "कोड भेजें") : isSignup ? "खाता बनाएँ" : "लॉग-इन करें"}
              </button>
            </form>

            {forgot && (
              <p className="auth-switch">
                <button
                  type="button"
                  className="auth-link"
                  onClick={() => {
                    setForgot(false);
                    setCodeSent(false);
                    setCode("");
                    setNewPassword("");
                    setError(null);
                    setInfo(null);
                  }}
                  disabled={busy}
                >
                  लॉग-इन पर वापस जाएँ
                </button>
              </p>
            )}

            <p className="auth-switch">
              {isSignup ? "पहले से खाता है?" : "नया ईमेल खाता चाहिए?"}{" "}
              <button
                type="button"
                className="auth-link"
                onClick={() => switchMode(isSignup ? "login" : "signup")}
                disabled={busy}
              >
                {isSignup ? "लॉग-इन करें" : "खाता बनाएँ"}
              </button>
            </p>

            <p className="auth-switch auth-note">
              <button type="button" className="auth-link" onClick={() => openEmail(false)} disabled={busy}>
                फ़ोन से लॉग-इन करें
              </button>
            </p>
          </>
        )}
        <PolicyLinks />
      </section>
    </main>
  );
}
