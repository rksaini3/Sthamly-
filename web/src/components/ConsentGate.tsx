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
            {tx("जारी रखने से पहले", "Before you continue")}
          </h2>
          <p className="consent-body">
            {tx(
              "हम आपकी चैट और प्रोफ़ाइल सिर्फ़ जवाब देने और सेवा चलाने के लिए इस्तेमाल करते हैं। डेटा आप कभी भी डाउनलोड या हटा सकते हैं।",
              "We use your chats and profile only to answer you and run the service. You can download or delete your data anytime.",
            )}
          </p>
          {error ? <p className="consent-error" role="alert">{error}</p> : null}
          <button type="button" className="consent-primary" onClick={() => void accept()} disabled={busy}>
            {busy ? tx("सेव हो रहा है…", "Saving…") : tx("सहमत हूँ", "I agree")}
          </button>
          <div className="consent-links">
            <Link to="/privacy">{tx("गोपनीयता नीति", "Privacy policy")}</Link>
            <span aria-hidden="true">·</span>
            <button type="button" className="consent-link" onClick={() => void signOut()} disabled={busy}>
              {tx("साइन आउट", "Sign out")}
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
