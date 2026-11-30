// Sthamly AI web: 24 ghante purani expert lead ki rating maangta hai (chat ke upar, ek baar).
// Login na ho ya koi lead due na ho to kuch nahi dikhta. Network fail par chup.

import { useEffect, useState } from "react";
import { getDueExpertRating, rateExpertLead } from "../api/client";
import "./ExpertSheet.css";

interface ExpertRatingProps {
  getAccessToken: () => Promise<string | null>;
}

export function ExpertRating({ getAccessToken }: ExpertRatingProps) {
  const [due, setDue] = useState<{ leadId: string; partnerName: string } | null>(null);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const token = await getAccessToken();
        if (token === null) return;
        const next = await getDueExpertRating(token);
        if (!cancelled) setDue(next);
      } catch {
        // Rating ka prompt na aaye to chat par koi asar nahi.
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [getAccessToken]);

  if (due === null || done) return null;

  async function rate(stars: number): Promise<void> {
    if (due === null) return;
    setError(null);
    try {
      const token = await getAccessToken();
      if (token === null) return;
      await rateExpertLead(token, due.leadId, stars);
      setDone(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "रेटिंग नहीं भेजी जा सकी।");
    }
  }

  return (
    <section className="card expert-rating" role="region" aria-label="एक्सपर्ट रेटिंग">
      <p>{due.partnerName} से बात कैसी रही?</p>
      <div className="expert-stars" role="group" aria-label="रेटिंग चुनें">
        {[1, 2, 3, 4, 5].map((n) => (
          <button key={n} type="button" aria-label={`${n} स्टार`} onClick={() => void rate(n)}>
            ★
          </button>
        ))}
      </div>
      {error !== null && <p className="expert-notice" role="alert">{error}</p>}
      <button type="button" className="expert-rating-skip" onClick={() => setDone(true)}>
        बाद में
      </button>
    </section>
  );
}
