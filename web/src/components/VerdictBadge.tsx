// Sthamly AI web: AI jawab ke neeche expert ka faisla. Hari patti jab sahi maana gaya; sudhaar ho to note bhi.

import type { VerificationTicket } from "../api/verification";
import "./VerifyExpertSheet.css";

interface VerdictBadgeProps {
  ticket: VerificationTicket | undefined;
}

export function VerdictBadge({ ticket }: VerdictBadgeProps) {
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

  return (
    <div className="verdict-badge verdict-ok" role="status">
      <p>
        <strong>Verified by {name}</strong> ✅
      </p>
      <p className="verdict-text">
        {ticket.verdict === "corrected" && ticket.expert_note
          ? `सुधार: ${ticket.expert_note}`
          : "एक्सपर्ट ने इस जवाब को सही माना।"}
      </p>
    </div>
  );
}
