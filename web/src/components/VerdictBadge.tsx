// Sthamly AI web: AI jawab ke neeche expert ka faisla. Hari patti jab sahi maana gaya; sudhaar ho to note bhi.
// Rating sirf ek baar, aur sirf jawab aane ke baad.

import { useState } from "react";
import { rateTicket, type VerificationTicket } from "../api/verification";
import "./VerifyExpertSheet.css";

interface VerdictBadgeProps {
  ticket: VerificationTicket | undefined;
  getAccessToken: () => Promise<string | null>;
  onRated: (ticketId: string, rating: number) => void;
}

export function VerdictBadge({ ticket, getAccessToken, onRated }: VerdictBadgeProps) {
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  if (!ticket) return null;

  if (ticket.status === "awaiting_payment") return null;
  if (ticket.status === "pending") {
    return <p className="verdict-badge verdict-wait">⏳ एक्सपर्ट जाँच रहे हैं। लगभग 30 मिनट लगेंगे।</p>;
  }
  if (ticket.status === "refunded") {
    return <p className="verdict-badge verdict-wait">एक्सपर्ट का जवाब नहीं आया, ₹49 वापस कर दिए गए हैं।</p>;
  }
  if (ticket.status !== "answered") return null;

  const name = ticket.expert?.name ?? "एक्सपर्ट";
  const rating = ticket.expert?.rating;

  async function rate(value: number): Promise<void> {
    if (!ticket || saving) return;
    setSaving(true);
    setErr(null);
    try {
      const token = await getAccessToken();
      if (!token) throw new Error("पहले लॉग-इन करें।");
      await rateTicket(token, ticket.id, value);
      onRated(ticket.id, value);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "रेटिंग नहीं हो पाई।");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="verdict-badge verdict-ok" role="status">
      <p>
        <strong>Verified by {name}</strong>
        {rating !== null && rating !== undefined ? ` ⭐ ${rating.toFixed(1)}` : ""} ✅
      </p>
      <p className="verdict-text">
        {ticket.verdict === "corrected" && ticket.expert_note
          ? `सुधार: ${ticket.expert_note}`
          : "एक्सपर्ट ने इस जवाब को सही माना।"}
      </p>
      {ticket.user_rating === null ? (
        <div className="verdict-rate" aria-label="एक्सपर्ट को रेट करें">
          <span>एक्सपर्ट को रेट करें:</span>
          {[1, 2, 3, 4, 5].map((n) => (
            <button key={n} type="button" className="verdict-star" disabled={saving} onClick={() => void rate(n)} aria-label={`${n} स्टार`}>
              ★
            </button>
          ))}
        </div>
      ) : (
        <p className="verdict-text">आपने {ticket.user_rating} स्टार दिए। धन्यवाद।</p>
      )}
      {err && <p className="verdict-err">{err}</p>}
    </div>
  );
}
