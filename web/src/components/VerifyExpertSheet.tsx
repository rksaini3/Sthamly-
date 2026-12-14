// Sthamly AI web: "असली एक्सपर्ट से जवाब चेक करवाएं (₹49)". Pehle expert chunein, phir ₹49 ka payment.
// Payment ke baad ticket expert ke paas jaata hai. Jawab 2 ghante mein; na aaye to paisa wapas.

import { useEffect, useState } from "react";
import { openCheckout } from "../api/billing";
import {
  CATEGORY_LABEL,
  createTicket,
  expertCategoryFor,
  listExperts,
  paiseToRupees,
  type ExpertCard,
} from "../api/verification";
import "./VerifyExpertSheet.css";

interface VerifyExpertSheetProps {
  question: string;
  answer: string;
  homeCategory: string;
  getAccessToken: () => Promise<string | null>;
  onClose: () => void;
  onPaid: (ticketId: string) => void;
}

export function VerifyExpertSheet({ question, answer, homeCategory, getAccessToken, onClose, onPaid }: VerifyExpertSheetProps) {
  const [experts, setExperts] = useState<ExpertCard[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [consent, setConsent] = useState(false);
  const [done, setDone] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const category = expertCategoryFor(homeCategory);
    listExperts(category)
      .then((res) => {
        if (active) setExperts(res.experts);
      })
      .catch(() => {
        if (active) setError("एक्सपर्ट की सूची नहीं आ पाई। थोड़ी देर बाद कोशिश करें।");
      });
    return () => {
      active = false;
    };
  }, [homeCategory]);

  async function pay(expert: ExpertCard): Promise<void> {
    setError(null);
    setBusyId(expert.id);
    try {
      const token = await getAccessToken();
      if (!token) throw new Error("पहले लॉग-इन करें।");
      const order = await createTicket(token, { expert_id: expert.id, question, ai_answer: answer, consent });
      const result = await openCheckout({
        key: order.key_id,
        order_id: order.order_id,
        amount: order.amount,
        currency: order.currency,
        description: "AI जवाब की एक्सपर्ट जाँच",
      });
      if (result === "paid") {
        onPaid(order.ticket_id);
        setDone(expert.name);
      } else {
        setError("भुगतान रद्द हुआ। कोई पैसा नहीं कटा।");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "कुछ गड़बड़ हो गई। दोबारा कोशिश करें।");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="vs-backdrop" role="presentation" onClick={onClose}>
      <section className="vs-sheet" role="dialog" aria-modal="true" aria-labelledby="vs-title" onClick={(e) => e.stopPropagation()}>
        <header className="vs-head">
          <h2 id="vs-title">असली एक्सपर्ट से जाँच</h2>
          <button type="button" className="vs-close" onClick={onClose} aria-label="बंद करें">
            ✕
          </button>
        </header>

        {done ? (
          <div className="vs-done" role="status">
            <p>
              <strong>{done}</strong> को आपका सवाल भेज दिया गया है। लगभग 30 मिनट में जवाब आएगा।
            </p>
            <p className="vs-note">2 घंटे में जवाब न आए तो ₹49 अपने-आप वापस हो जाएँगे।</p>
            <button type="button" className="vs-btn" onClick={onClose}>
              बंद करें
            </button>
          </div>
        ) : (
          <>
            <p className="vs-note">
              ₹49 में एक्सपर्ट इस AI जवाब को देखेगा और बताएगा कि सही है या नहीं। जवाब 2 घंटे के अंदर आएगा।
            </p>

            {/* Fare summary: payment se pehle hi pakka daam aur shart dikhti hai (koi chhupa shulk nahi). */}
            <div className="vs-fare" aria-label="किराया विवरण">
              <div className="vs-fare-row vs-fare-total">
                <span>कुल</span>
                <strong>{paiseToRupees(4900)}</strong>
              </div>
              <div className="vs-fare-row">
                <span>एक्सपर्ट का हिस्सा</span>
                <span>₹35</span>
              </div>
              <div className="vs-fare-row">
                <span>प्लेटफ़ॉर्म शुल्क</span>
                <span>₹14</span>
              </div>
              <p className="vs-fare-note">
                लक्ष्य लगभग 30 मिनट। 2 घंटे में जवाब न आए तो पूरे ₹49 अपने-आप वापस। भुगतान से पहले कोई अतिरिक्त शुल्क नहीं।
              </p>
            </div>

            {experts === null && !error && <p className="vs-note">एक्सपर्ट लोड हो रहे हैं…</p>}
            {experts !== null && experts.length === 0 && (
              <p className="vs-note">इस विषय में अभी कोई एक्सपर्ट उपलब्ध नहीं है।</p>
            )}

            <label className="vs-consent">
              <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
              <span>
                मैं सहमत हूँ कि मेरा यह सवाल और AI का जवाब चुने गए एक्सपर्ट को सिर्फ़ जाँच के लिए दिखाया जाएगा।
              </span>
            </label>

            <ul className="vs-list">
              {(experts ?? []).map((e) => (
                <li key={e.id} className="vs-card">
                  <div className="vs-card-top">
                    <strong>{e.name}</strong>
                    <span className="vs-rating">{e.rating !== null ? `⭐ ${e.rating.toFixed(1)}` : "नया"}</span>
                  </div>
                  <p className="vs-meta">
                    {CATEGORY_LABEL[e.category]} · {e.experience_years} साल का अनुभव
                  </p>
                  {e.bio && <p className="vs-bio">{e.bio}</p>}
                  <button
                    type="button"
                    className="vs-btn"
                    disabled={busyId !== null || !consent}
                    onClick={() => void pay(e)}
                  >
                    {busyId === e.id ? "खुल रहा है…" : `${paiseToRupees(4900)} दें और जाँच करवाएं`}
                  </button>
                </li>
              ))}
            </ul>

            {error && (
              <p className="vs-error" role="alert">
                {error}
              </p>
            )}
          </>
        )}
      </section>
    </div>
  );
}
