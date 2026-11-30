// Sthamly AI web: "एक्सपर्ट से जुड़ें" sheet (jawab ke ⋮ menu se khulti hai).
// Flow: shahar/pincode → area ke partners (ek chunein) → consent → lead bani → partner ka WhatsApp khula.
// Khaali list = "इस क्षेत्र में अभी उपलब्ध नहीं (Not Available)" + partner banne ka link. Error nahi.
// Login ke bina lead nahi banti (WhatsApp OTP login). Ek din mein 2 lead ki seema server par hai.

import { useEffect, useRef, useState } from "react";
import {
  ApiClientError,
  createExpertLead,
  getExperts,
  type ExpertView,
} from "../api/client";
import { supportHref } from "../lib/support";
import "./ExpertSheet.css";

const CATEGORY_LABEL: Record<ExpertView["category"], string> = {
  csc: "CSC केंद्र",
  ca: "CA",
  lawyer: "वकील",
};

interface ExpertSheetProps {
  question: string;
  getAccessToken: () => Promise<string | null>;
  onClose: () => void;
}

type Status = "idle" | "loading" | "ready" | "error";
type Step = "search" | "consent";

export function ExpertSheet({ question, getAccessToken, onClose }: ExpertSheetProps) {
  const [city, setCity] = useState("");
  const [pincode, setPincode] = useState("");
  const [status, setStatus] = useState<Status>("idle");
  const [experts, setExperts] = useState<ExpertView[]>([]);
  const [picked, setPicked] = useState<ExpertView | null>(null);
  const [step, setStep] = useState<Step>("search");
  const [agreed, setAgreed] = useState(false);
  const [sending, setSending] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [needsLogin, setNeedsLogin] = useState(false);
  const sheetRef = useRef<HTMLDivElement | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    sheetRef.current?.focus();
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  // Sheet band hone par chalti khoj bhi band. Alag effect, taaki onClose badalne par khoj na tooti.
  useEffect(() => {
    return () => abortRef.current?.abort();
  }, []);

  async function search(): Promise<void> {
    setNotice(null);
    if (city.trim() === "" && pincode.trim() === "") {
      setNotice("शहर या पिनकोड में से कुछ लिखें।");
      return;
    }
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setStatus("loading");
    setPicked(null);
    try {
      const list = await getExperts({ city, pincode }, controller.signal);
      setExperts(list);
      setStatus("ready");
    } catch (err) {
      if (controller.signal.aborted) return;
      setStatus("error");
      setNotice(err instanceof ApiClientError ? err.message : "अभी खोज नहीं हो पाई। थोड़ी देर बाद फिर देखें।");
    }
  }

  async function send(): Promise<void> {
    if (picked === null) return;
    setNotice(null);
    setNeedsLogin(false);
    setSending(true);
    try {
      const token = await getAccessToken();
      if (token === null) {
        setNeedsLogin(true);
        setNotice("एक्सपर्ट से जुड़ने के लिए WhatsApp OTP से लॉग-इन करें।");
        return;
      }
      const lead = await createExpertLead(token, picked.id, question);
      window.open(lead.whatsappUrl, "_blank", "noopener,noreferrer");
      onClose();
    } catch (err) {
      if (err instanceof ApiClientError && err.code === "unauthenticated") {
        setNeedsLogin(true);
      }
      setNotice(err instanceof Error ? err.message : "लीड नहीं भेजी जा सकी। दोबारा कोशिश करें।");
    } finally {
      setSending(false);
    }
  }

  const partnerJoin = supportHref();
  const shortQuestion = question.length > 120 ? `${question.slice(0, 120)}…` : question;

  return (
    <div className="expert-scrim" onClick={onClose}>
      <div
        ref={sheetRef}
        className="expert-sheet"
        role="dialog"
        aria-modal="true"
        aria-labelledby="expert-sheet-title"
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="expert-grab" aria-hidden="true" />
        <h2 id="expert-sheet-title" className="expert-title">
          {step === "search" ? "एक्सपर्ट से जुड़ें" : "सहमति"}
        </h2>

        {step === "search" && (
          <>
            <form
              className="expert-search"
              onSubmit={(e) => {
                e.preventDefault();
                void search();
              }}
            >
              <label className="expert-field">
                शहर
                <input value={city} maxLength={40} onChange={(e) => setCity(e.target.value)} placeholder="जैसे लखनऊ" />
              </label>
              <label className="expert-field">
                पिनकोड (वैकल्पिक)
                <input
                  inputMode="numeric"
                  value={pincode}
                  maxLength={6}
                  onChange={(e) => setPincode(e.target.value.replace(/\D/g, ""))}
                  placeholder="226010"
                />
              </label>
              <button type="submit" className="btn-primary" disabled={status === "loading"}>
                {status === "loading" ? "खोज रहे हैं…" : "खोजें"}
              </button>
            </form>

            {notice !== null && <p className="expert-notice" role="alert">{notice}</p>}

            {status === "ready" && experts.length === 0 && (
              <div className="expert-unavailable" role="status">
                <p>
                  <strong>आपके क्षेत्र में अभी उपलब्ध नहीं है (Not Available)।</strong>
                </p>
                {partnerJoin !== null && (
                  <a className="expert-join" href={partnerJoin} target="_blank" rel="noopener noreferrer">
                    पार्टनर के रूप में जुड़ें
                  </a>
                )}
              </div>
            )}

            {status === "ready" && experts.length > 0 && (
              <>
                <p className="muted small">एक एक्सपर्ट चुनें। रेटिंग के हिसाब से क्रम।</p>
                <ul className="expert-list">
                  {experts.map((ex) => {
                    const on = picked?.id === ex.id;
                    return (
                      <li key={ex.id}>
                        <button
                          type="button"
                          className={on ? "expert-card expert-card-on" : "expert-card"}
                          role="radio"
                          aria-checked={on}
                          onClick={() => setPicked(ex)}
                        >
                          <span className="expert-info">
                            <span className="expert-name">
                              {ex.name}
                              {ex.verified && <span className="expert-verified"> ✔ सत्यापित</span>}
                            </span>
                            <span className="muted small">
                              {CATEGORY_LABEL[ex.category]} · {ex.city}
                              {ex.specialty !== "" ? ` · ${ex.specialty}` : ""}
                            </span>
                            <span className="small">
                              {ex.ratingCount > 0
                                ? `★ ${ex.rating.toFixed(1)} (${ex.ratingCount} रेटिंग)`
                                : "अभी कोई रेटिंग नहीं"}
                            </span>
                          </span>
                          <span className="expert-check">{on ? "चुना गया" : "चुनें"}</span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
                <div className="expert-actions">
                  <button type="button" className="btn-ghost" onClick={onClose}>
                    बंद करें
                  </button>
                  <button type="button" className="btn-primary" disabled={picked === null} onClick={() => setStep("consent")}>
                    इन्हें चुनें
                  </button>
                </div>
              </>
            )}
          </>
        )}

        {step === "consent" && picked !== null && (
          <>
            <p>
              आपका सवाल सिर्फ़ <strong>{picked.name}</strong> को WhatsApp पर भेजा जाएगा। किसी और को कुछ नहीं जाएगा।
            </p>
            <blockquote className="expert-quote">{shortQuestion}</blockquote>
            <label className="expert-consent">
              <input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} />
              <span>मैं सहमत हूँ</span>
            </label>
            {notice !== null && <p className="expert-notice" role="alert">{notice}</p>}
            {needsLogin && (
              <a className="expert-join" href="/login">
                लॉग-इन करें
              </a>
            )}
            <div className="expert-actions">
              <button
                type="button"
                className="btn-ghost"
                onClick={() => {
                  setNotice(null);
                  setNeedsLogin(false);
                  setStep("search");
                }}
              >
                वापस
              </button>
              <button type="button" className="btn-primary" disabled={!agreed || sending} onClick={() => void send()}>
                {sending ? "भेज रहे हैं…" : "WhatsApp पर भेजें"}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
