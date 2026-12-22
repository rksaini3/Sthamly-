// Pehli baar ek hi sheet mein saari sahmati: DPDP (login ke baad) aur cookies ki pasand.
// Guest ko sirf cookie wali sheet dikhti hai. Login user ko DPDP + cookie ek saath.
import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { useAuth } from "../auth/AuthProvider";
import { useLang } from "../lib/langContext";
import { acceptConsent, fetchConsent } from "../api/consent";
import { applyAnalyticsConsent, readCookieChoice, writeCookieChoice, type CookieChoice } from "../lib/cookieConsent";

type State = "checking" | "needed" | "ok";

export function ConsentGate({ children }: { children: React.ReactNode }) {
  const { status, getAccessToken, signOut } = useAuth();
  const { lang } = useLang();
  const location = useLocation();
  const tx = (hi: string, en: string) => (lang === "en" ? en : hi);

  const [state, setState] = useState<State>("checking");
  const [version, setVersion] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [cookieNeeded, setCookieNeeded] = useState(() => readCookieChoice() === null);
  const [choice, setChoice] = useState<CookieChoice>("essential");

  const signedIn = status === "signed_in";

  useEffect(() => {
    if (!signedIn) return;
    let cancelled = false;
    (async () => {
      try {
        const token = await getAccessToken();
        if (!token) return;
        const c = await fetchConsent(token);
        if (cancelled) return;
        setVersion(c.version);
        setState(c.accepted ? "ok" : "needed");
      } catch {
        // Check nahi ho paya: app na roke, agli baar phir check hoga.
        if (!cancelled) setState("ok");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [signedIn, getAccessToken]);

  // Gopniyata wale pages par overlay nahi, taaki user link padh sake.
  const onPolicyPage = location.pathname.startsWith("/privacy");
  if (onPolicyPage) return <>{children}</>;

  const dpdpNeeded = signedIn && state === "needed";
  // Cookie sheet: guest turant; login user tabhi jab DPDP check ho chuka ho (ek-ek karke nahi).
  const cookieOnly = cookieNeeded && !dpdpNeeded && (!signedIn || state === "ok");
  if (!dpdpNeeded && !cookieOnly) return <>{children}</>;

  const save = async () => {
    setBusy(true);
    setError("");
    try {
      if (dpdpNeeded) {
        const token = await getAccessToken();
        if (!token) throw new Error("no token");
        await acceptConsent(token, version);
      }
      if (cookieNeeded) {
        writeCookieChoice(choice);
        applyAnalyticsConsent(choice);
        setCookieNeeded(false);
      }
      if (dpdpNeeded) setState("ok");
    } catch {
      setError(tx("सहमति सेव नहीं हो पाई। फिर कोशिश करें।", "Could not save your consent. Please try again."));
    } finally {
      setBusy(false);
    }
  };

  const title = dpdpNeeded
    ? tx("जारी रखने से पहले", "Before you continue")
    : tx("Cookies की पसंद", "Your cookie choice");
  const buttonLabel = busy
    ? tx("सेव हो रहा है…", "Saving…")
    : dpdpNeeded
      ? tx("सहमत हूँ और जारी रखें", "I agree and continue")
      : tx("सेव करें", "Save");

  const options: Array<{ id: CookieChoice; hi: string; en: string; subHi: string; subEn: string }> = [
    {
      id: "essential",
      hi: "सिर्फ़ ज़रूरी",
      en: "Essential only",
      subHi: "लॉग-इन और सुरक्षा के लिए। Analytics बंद रहेगा।",
      subEn: "For login and security. Analytics stays off.",
    },
    {
      id: "all",
      hi: "Analytics भी",
      en: "Accept analytics too",
      subHi: "Google Analytics से ऐप बेहतर बनाने में मदद। बाद में बदल सकते हैं।",
      subEn: "Helps us improve the app with Google Analytics. You can change it later.",
    },
  ];

  return (
    <>
      {children}
      <div className="consent-overlay" role="dialog" aria-modal="true" aria-labelledby="consent-title">
        <div className="consent-sheet">
          <h2 id="consent-title" className="consent-title">{title}</h2>

          {dpdpNeeded && (
            <p className="consent-body">
              {tx(
                "हम आपकी चैट और प्रोफ़ाइल सिर्फ़ जवाब देने और सेवा चलाने के लिए इस्तेमाल करते हैं। डेटा आप कभी भी डाउनलोड या हटा सकते हैं।",
                "We use your chats and profile only to answer you and run the service. You can download or delete your data anytime.",
              )}
            </p>
          )}

          {cookieNeeded && (
            <fieldset className="consent-options">
              <legend className="consent-legend">
                {tx("Cookies कैसे इस्तेमाल हों?", "How may we use cookies?")}
              </legend>
              {options.map((o) => {
                const checked = choice === o.id;
                return (
                  <label key={o.id} className="consent-option" data-checked={checked ? "true" : "false"}>
                    <input
                      type="radio"
                      name="cookie-choice"
                      value={o.id}
                      checked={checked}
                      onChange={() => setChoice(o.id)}
                    />
                    <span className="consent-option-text">
                      <span className="consent-option-title">{tx(o.hi, o.en)}</span>
                      <span className="consent-option-sub">{tx(o.subHi, o.subEn)}</span>
                    </span>
                  </label>
                );
              })}
            </fieldset>
          )}

          {error ? <p className="consent-error" role="alert">{error}</p> : null}

          <button type="button" className="consent-primary" onClick={() => void save()} disabled={busy}>
            {buttonLabel}
          </button>

          <div className="consent-links">
            <Link to="/privacy">{tx("गोपनीयता नीति", "Privacy policy")}</Link>
            {signedIn && (
              <>
                <span aria-hidden="true">·</span>
                <button type="button" className="consent-link" onClick={() => void signOut()} disabled={busy}>
                  {tx("साइन आउट", "Sign out")}
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
