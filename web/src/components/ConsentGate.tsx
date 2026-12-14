// Sthamly AI web: pehli baar (ya naye version par) login ke baad DPDP sahmati maangna.
// Bina sahmati ke app nahi chalta; user chaahe to sign out kar sakta hai.
import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { useAuth } from "../auth/AuthProvider";
import { useLang } from "../lib/langContext";
import { acceptConsent, fetchConsent } from "../api/consent";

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

  useEffect(() => {
    if (status !== "signed_in") return;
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
  }, [status, getAccessToken]);

  // Gopniyata nti wale pages par overlay nahi, taaki user link padh sake.
  const onPolicyPage = location.pathname.startsWith("/privacy");
  if (status !== "signed_in" || state === "ok" || onPolicyPage) return <>{children}</>;
  if (state === "checking") return <>{children}</>;

  const accept = async () => {
    setBusy(true);
    setError("");
    try {
      const token = await getAccessToken();
      if (!token) throw new Error("no token");
      await acceptConsent(token, version);
      setState("ok");
    } catch {
      setError(tx("सहमति सेव नहीं हो पाई। फिर कोशिश करें।", "Could not save your consent. Please try again."));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      {children}
      <div className="consent-overlay" role="dialog" aria-modal="true" aria-labelledby="consent-title">
        <div className="consent-sheet">
          <h2 id="consent-title" className="consent-title">
            {tx("आपकी जानकारी और सहमति", "Your data and consent")}
          </h2>
          <p className="consent-body">
            {tx(
              "Sthamly आपकी चैट, प्रोफ़ाइल (नाम, भाषा, भूमिका) और उपयोग की जानकारी सिर्फ़ आपको सही जवाब और सेवा देने के लिए इस्तेमाल करता है। आप कभी भी अपना डेटा डाउनलोड या डिलीट कर सकते हैं।",
              "Sthamly uses your chats, profile (name, language, role) and usage details only to give you accurate answers and the service. You can download or delete your data at any time.",
            )}
          </p>
          <p className="consent-body">
            <Link to="/privacy">{tx("पूरी गोपनीयता नीति पढ़ें", "Read the full privacy policy")}</Link>
          </p>
          {error ? <p className="consent-error" role="alert">{error}</p> : null}
          <div className="consent-actions">
            <button type="button" className="consent-primary" onClick={() => void accept()} disabled={busy}>
              {busy ? tx("सेव हो रहा है…", "Saving…") : tx("सहमत हूँ और जारी रखें", "I agree and continue")}
            </button>
            <button type="button" className="consent-secondary" onClick={() => void signOut()} disabled={busy}>
              {tx("साइन आउट करें", "Sign out")}
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
