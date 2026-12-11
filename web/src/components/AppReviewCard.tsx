// Sthamly web: ऐप की समीक्षा का कार्ड (Settings mein). 1-5 स्टार, छोटा कमेंट, एक बार में सेव, बाद में बदल सकते हैं।
import { useEffect, useState } from "react";
import { getAppReview, submitAppReview } from "../api/client";
import { useAuth } from "../auth/AuthProvider";
import { useLang } from "../lib/langContext";
import { t } from "../lib/uiText";
import "./AppReviewCard.css";

const MAX_COMMENT = 500;

export function AppReviewCard() {
  const { getAccessToken } = useAuth();
  const { lang } = useLang();
  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);
  const [comment, setComment] = useState("");
  const [saved, setSaved] = useState(false);
  const [status, setStatus] = useState<"idle" | "saving" | "done" | "error">("idle");

  // पहले से दी गई समीक्षा दिखाएँ ताकि यूज़र उसे बदल सके।
  useEffect(() => {
    let alive = true;
    void (async () => {
      try {
        const token = await getAccessToken();
        if (!token) return;
        const res = await getAppReview(token);
        if (!alive || !res.review) return;
        setRating(res.review.rating);
        setComment(res.review.comment ?? "");
        setSaved(true);
      } catch {
        // समीक्षा न दिखे तो भी फ़ॉर्म चलता रहे।
      }
    })();
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function submit() {
    if (rating < 1) return;
    setStatus("saving");
    try {
      const token = await getAccessToken();
      if (!token) throw new Error("no token");
      const trimmed = comment.trim();
      await submitAppReview(token, rating, trimmed.length > 0 ? trimmed : null);
      setSaved(true);
      setStatus("done");
    } catch {
      setStatus("error");
    }
  }

  const shown = hover || rating;

  return (
    <div className="app-review">
      <p className="app-review-hint">{t(lang, "appReviewHint")}</p>

      <div className="app-review-stars" role="radiogroup" aria-label={t(lang, "appReviewPick")}>
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            role="radio"
            aria-checked={rating === n}
            aria-label={`${n} ★`}
            className={`app-review-star${n <= shown ? " on" : ""}`}
            onMouseEnter={() => setHover(n)}
            onMouseLeave={() => setHover(0)}
            onFocus={() => setHover(n)}
            onBlur={() => setHover(0)}
            onClick={() => {
              setRating(n);
              setStatus("idle");
            }}
          >
            ★
          </button>
        ))}
      </div>

      <label className="app-review-label">
        <span>{t(lang, "appReviewComment")}</span>
        <textarea
          className="app-review-text"
          value={comment}
          maxLength={MAX_COMMENT}
          rows={3}
          onChange={(e) => {
            setComment(e.target.value);
            setStatus("idle");
          }}
        />
      </label>

      <div className="app-review-actions">
        <button
          type="button"
          className="app-review-submit"
          disabled={rating < 1 || status === "saving"}
          onClick={() => void submit()}
        >
          {saved ? t(lang, "appReviewUpdate") : t(lang, "appReviewSubmit")}
        </button>
        {status === "done" && <span className="app-review-ok" role="status">{t(lang, "appReviewThanks")}</span>}
        {status === "error" && <span className="app-review-err" role="alert">{t(lang, "appReviewError")}</span>}
      </div>
    </div>
  );
}
