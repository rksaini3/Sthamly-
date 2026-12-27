// Sthamly AI web: dost ka bheja agent link (/agent/<token>). Bina login naam aur starters dikhte hain;
// login ke bina chat shuru ho sakti hai, "जोड़ें" par login maanga jata hai, phir apne account mein copy banti hai.
// Dost ke apps ya data nahi aate. Bhasha app ki bhasha se chalti hai (Hindi default).
import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { acceptSharedAgentApi, previewPublicAgentShareApi } from "../api/client";
import { useAuth } from "../auth/AuthProvider";
import { setGuestAgent } from "../lib/guestAgent";
import { useLang } from "../lib/langContext";
import "./TeamPage.css";

type Preview = { name: string; starters: string[]; needsPassword: boolean; access: string; live: boolean };

// Buttons apne content jitne chhote, poori chaudai nahi.
const BUTTON_STYLE = { justifySelf: "start", padding: "10px 16px", fontSize: "0.95rem", borderRadius: 8 } as const;

export function AgentSharePage() {
  const { getAccessToken, status } = useAuth();
  const { lang } = useLang();
  const tx = (hi: string, en: string): string => (lang === "en" ? en : hi);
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
        if (!cancelled) {
          setPreview({ name: res.name, starters: res.starters, needsPassword: res.needs_password, access: res.access, live: res.live === true });
        }
      } catch (err) {
        if (cancelled) return;
        // Band link: page par rokne ke bajaay seedha chat, wahan ek line batati hai.
        if (err instanceof Error && err.message === "link_closed") {
          navigate("/chat", { replace: true, state: { linkClosed: true } });
          return;
        }
        setError(tx("लिंक अभी नहीं खुल पाया। थोड़ी देर बाद फिर कोशिश करें।", "The link could not be opened right now. Try again in a while."));
      }
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  // Bina login aur khula (public) link: seedha chat par. Is page ki zaroorat nahi.
  useEffect(() => {
    if (!preview || status !== "signed_out" || preview.needsPassword || preview.access !== "public") return;
    setGuestAgent({ token, name: preview.name });
    navigate("/chat", { replace: true });
  }, [preview, status, token, navigate]);

  // Login hai aur khula live link: khud judkar seedha usi agent ki chat.
  const autoOpen = preview !== null && status === "signed_in" && preview.live && preview.access === "public";
  useEffect(() => {
    if (autoOpen) void add();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoOpen, token]);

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
      const chatState = { agentId: res.live_agent_id ?? res.agent?.id ?? null };
      if (res.trial_credits > 0) {
        // Bonus ki line dikhane ke liye thoda ruk kar chat par jaate hain.
        setBonus(res.trial_credits);
        setAdded(true);
        window.setTimeout(() => navigate("/chat", { replace: true, state: chatState }), 1800);
        return;
      }
      setAdded(true);
      navigate("/chat", { replace: true, state: chatState });
    } catch (err) {
      setError(err instanceof Error && err.message ? err.message : tx("एजेंट जोड़ा नहीं जा सका।", "The agent could not be added."));
      setBusy(false);
    }
  }

  return (
    <main className="team-page">
      <h1>{tx("आपके दोस्त ने एक AI एजेंट भेजा है", "A friend sent you an AI agent")}</h1>
      {error && <p className="team-error" role="alert">{error}</p>}
      {error && !preview && (
        <button type="button" onClick={() => navigate("/chat")} style={BUTTON_STYLE}>
          {tx("Sthamly खोलें", "Open Sthamly")}
        </button>
      )}
      {!error && !preview && <p>{tx("खुल रहा है…", "Opening…")}</p>}
      {preview && (
        <>
          <h2>{preview.name}</h2>
          <p>{tx("यह एजेंट इन विषयों पर सवालों के जवाब देता है। नीचे दिए सवाल जैसे भी पूछ सकते हैं:", "This agent answers questions on its topic. You can ask questions like these:")}</p>
          <ul>
            {preview.starters.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ul>
          {isGuest && preview.access !== "public" && (
            <p>{tx("इस लिंक से चैट के लिए लॉग-इन करें।", "Log in to chat through this link.")}</p>
          )}
          <p>
            <strong>{tx("अपने खाते में रखना है?", "Want to keep it in your account?")}</strong>{" "}
            {tx(
              "लॉग-इन करके इसे जोड़ें। फिर यह एजेंट आपका अपना हो जाएगा, और आप इसके निर्देश अपने हिसाब से बदल सकेंगे।",
              "Log in and add it. Then this agent becomes yours, and you can change its instructions as you like.",
            )}
          </p>
          {preview.needsPassword && (
            <label>
              {tx("यह लिंक पासवर्ड माँगता है। मालिक से पासवर्ड लें।", "This link needs a password. Ask the owner for it.")}
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="off"
                placeholder={tx("मालिक से लिया पासवर्ड", "Password from the owner")}
              />
            </label>
          )}
          {bonus > 0 && (
            <p role="status">{tx(`पहली बार एजेंट जोड़ने पर ${bonus} बोनस क्रेडिट जोड़े गए।`, `You got ${bonus} bonus credits for adding your first agent.`)}</p>
          )}
          <button
            type="button"
            onClick={() => void add()}
            disabled={busy || added || (preview.needsPassword && password.length === 0)}
            style={BUTTON_STYLE}
          >
            {busy ? tx("जोड़ा जा रहा है…", "Adding…") : tx("लॉग-इन करके अपने खाते में जोड़ें", "Log in and add to my account")}
          </button>
        </>
      )}
    </main>
  );
}
