// Sthamly AI web: dost ka bheja agent link (/agent/<token>). Bina login naam aur starters dikhte hain;
// "जोड़ें" par login maanga jata hai, phir apne account mein copy banti hai. Dost ke apps ya data nahi aate.
import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { acceptSharedAgentApi, previewPublicAgentShareApi } from "../api/client";
import { useAuth } from "../auth/AuthProvider";
import { setGuestAgent } from "../lib/guestAgent";
import "./TeamPage.css";

type Preview = { name: string; starters: string[]; needsPassword: boolean };

export function AgentSharePage() {
  const { getAccessToken, status } = useAuth();
  const isGuest = status === "signed_out";
  const { token = "" } = useParams();
  const navigate = useNavigate();
  const [preview, setPreview] = useState<Preview | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [added, setAdded] = useState(false);
  const [bonus, setBonus] = useState(0);
  // Live link par password maange to yahan bharta hai.
  const [password, setPassword] = useState("");

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const res = await previewPublicAgentShareApi(token);
        if (!cancelled) setPreview({ name: res.name, starters: res.starters, needsPassword: res.needs_password });
      } catch (err) {
        if (!cancelled) setError(err instanceof Error && err.message ? err.message : "यह लिंक नहीं खुल पाया।");
      }
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  // Bina login: is agent se seedha chat (guest seema mein, apps ke bina).
  function chatAsGuest() {
    if (!preview) return;
    setGuestAgent({ token, name: preview.name });
    navigate("/chat");
  }

  async function add() {
    if (busy || added) return;
    setBusy(true);
    setError(null);
    try {
      const access = await getAccessToken();
      // Login nahi hai to pehle login: link ka rasta App ne yaad rakha hai, login ke baad wapas isi par aayenge.
      if (!access) {
        setBusy(false);
        navigate("/login");
        return;
      }
      const res = await acceptSharedAgentApi(access, token, preview?.needsPassword ? password : undefined);
      if (res.trial_credits > 0) {
        // Bonus ki line dikhane ke liye thoda ruk kar chat par jaate hain.
        setBonus(res.trial_credits);
        setAdded(true);
        window.setTimeout(() => navigate("/chat", { replace: true }), 1800);
        return;
      }
      setAdded(true);
      navigate("/chat", { replace: true });
    } catch (err) {
      setError(err instanceof Error && err.message ? err.message : "एजेंट जोड़ा नहीं जा सका।");
      setBusy(false);
    }
  }

  return (
    <main className="team-page">
      <h1>दोस्त का एजेंट</h1>
      {error && <p className="team-error" role="alert">{error}</p>}
      {!error && !preview && <p>खुल रहा है…</p>}
      {preview && (
        <>
          <h2>{preview.name}</h2>
          <ul>
            {preview.starters.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ul>
          <p>इसे जोड़ने पर आपके खाते में इसका अपना रीमिक्स बनेगा: वही नाम और भूमिका, नए साफ़ निर्देशों के साथ।</p>
          <p>यह एजेंट आपके अपने खाते और क्रेडिट का इस्तेमाल करेगा। भेजने वाले की निजी चैट या ईमेल इससे साझा नहीं होंगे।</p>
          {preview.needsPassword && (
            <label>
              यह लिंक पासवर्ड माँगता है। मालिक से पासवर्ड लें।
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="off"
                placeholder="मालिक से लिया पासवर्ड"
              />
            </label>
          )}
          {bonus > 0 && <p role="status">पहली बार एजेंट जोड़ने पर {bonus} बोनस क्रेडिट जोड़े गए।</p>}
          {isGuest && (
            <button type="button" onClick={chatAsGuest}>
              इस एजेंट से चैट करें (बिना लॉग-इन)
            </button>
          )}
          <button type="button" onClick={() => void add()} disabled={busy || added || (preview.needsPassword && password.length === 0)}>
            {busy ? "जोड़ा जा रहा है…" : "मेरे एजेंट्स में जोड़ें (लॉग-इन ज़रूरी)"}
          </button>
        </>
      )}
    </main>
  );
}
