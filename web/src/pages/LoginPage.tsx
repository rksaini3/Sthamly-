// Sthamly AI web: login. Sirf do raaste: Google, aur email par code. Password ka raasta nahi hai.
// Naye user ka khata login ke waqt apne-aap banta hai. Phone ka kadam login ke baad alag screen par hai.

import { useEffect, useState } from "react";
import { useAuth } from "../auth/AuthProvider";
import { EmailOtpLogin } from "../components/EmailOtpLogin";
import { primeGoogleChooser } from "../lib/googleOneTap";
import { saveRefCode } from "../api/billing";
import { PolicyLinks } from "../components/PolicyLinks";
import { NeuronSim } from "../components/NeuronSim";
import { Link } from "react-router-dom";
import "../styles/login-method.css";
import "../styles/login-claude.css";
import "../styles/login-sheet.css";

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
  const { signInWithGoogle } = useAuth();
  // Login screen English mein hi rehta hai.
  const tx = (_hi: string, en: string): string => en;

  const [view, setView] = useState<"choose" | "email">("choose");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Sheet band ho ya na khule to neeche ek link dikhta hai. User khud dabaye tabhi Google ke page par jaate hain.
  const [showPageLink, setShowPageLink] = useState(false);

  // Page khulte hi Google chooser taiyaar karo, taaki Google button dabane par popup turant khule.
  useEffect(() => {
    primeGoogleChooser();
  }, []);

  // Invite link (?ref=CODE) ko yaad rakhte hain. Phone pakka hone par inaam claim hota hai.
  useEffect(() => {
    const ref = new URLSearchParams(window.location.search).get("ref");
    if (ref && /^[A-Za-z0-9]{4,12}$/.test(ref)) saveRefCode(ref);
  }, []);

  async function handleGoogle(viaPage = false): Promise<void> {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      // Chooser se account chuna to session ban jaata hai. Redirect fallback par busy rehne do.
      const outcome = await signInWithGoogle(viaPage);
      // Redirect par busy rehne do. Session bana ya user ne band kiya to button wapas chalu.
      if (outcome === "cancelled") setShowPageLink(true);
      if (outcome !== "redirect") setBusy(false);
    } catch (err) {
      setError(
        err instanceof Error && err.message
          ? err.message
          : tx("Google से लॉग-इन नहीं हो सका। दोबारा कोशिश करें।", "Could not sign in with Google. Please try again."),
      );
      setBusy(false);
    }
  }

  return (
    <main className="lg-page">
      <section className="lg-card" aria-labelledby="auth-title">
        <NeuronSim />
        <div className="lg-head">
          <h1 id="auth-title" className="lg-title">
            {tx("Sthamly में लॉग-इन करें", "Sign in to Sthamly")}
          </h1>
          <p className="lg-sub">{tx("जारी रखने का तरीका चुनें।", "Choose a way to continue.")}</p>
        </div>

        {view === "choose" ? (
          <div className="lg-actions">
            <button
              type="button"
              onClick={() => void handleGoogle()}
              disabled={busy}
              className="lg-btn lg-btn-google"
              aria-label={tx("Google से जारी रखें", "Continue with Google")}
            >
              <GoogleIcon />
              <span>{tx("Google से जारी रखें", "Continue with Google")}</span>
            </button>
            {showPageLink && (
              <button type="button" className="lg-page-link" onClick={() => void handleGoogle(true)} disabled={busy}>
                Account list not showing? Open Google sign-in page
              </button>
            )}
            <div className="lg-or" aria-hidden="true">
              <span>{tx("या", "OR")}</span>
            </div>
            <button type="button" className="lg-btn lg-btn-email" onClick={() => setView("email")} disabled={busy}>
              <span>{tx("ईमेल से जारी रखें", "Continue with Email")}</span>
            </button>
            {error && (
              <p className="lg-error" role="alert">
                {error}
              </p>
            )}
          </div>
        ) : (
          <div className="lg-actions">
            <EmailOtpLogin onBack={() => setView("choose")} />
          </div>
        )}

        <div className="lg-legal">
          <p>
            {tx("जारी रखकर आप हमारी ", "By continuing, you agree to our ")}
            <Link to="/terms">{tx("शर्तों", "Terms")}</Link>
            {tx(" और ", " and ")}
            <Link to="/privacy">{tx("गोपनीयता नीति", "Privacy Policy")}</Link>
            {tx(" से सहमत होते हैं।", ".")}
          </p>
          <PolicyLinks lang="en" />
        </div>
      </section>
    </main>
  );
}
