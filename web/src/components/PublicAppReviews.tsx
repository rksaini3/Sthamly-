// Sthamly home page: manzoor ki hui app-samiksha ka chhota summary (ausat star + 3 comment). Count 0 ho to kuch nahi dikhta.
import { useEffect, useState } from "react";
import { getPublicAppReviews, type PublicAppReviews as Data } from "../api/client";
import type { SupportedLanguage } from "../lib/languages";

export function PublicAppReviews({ lang }: { lang: SupportedLanguage }) {
  const [data, setData] = useState<Data | null>(null);

  useEffect(() => {
    const ctrl = new AbortController();
    getPublicAppReviews(ctrl.signal)
      .then(setData)
      .catch(() => setData(null));
    return () => ctrl.abort();
  }, []);

  if (!data || data.count === 0 || data.average === null) return null;

  const en = lang === "en";
  return (
    <section className="public-reviews" aria-label={en ? "App reviews" : "ऐप की समीक्षाएँ"}>
      <p className="public-reviews-score">
        <span aria-hidden="true">★</span> {data.average.toFixed(1)} · {data.count}{" "}
        {en ? "reviews" : "समीक्षाएँ"}
      </p>
      {data.reviews.slice(0, 3).map((r, i) => (
        <blockquote key={i} className="public-reviews-quote">
          <span aria-label={`${r.rating} stars`}>{"★".repeat(r.rating)}</span> {r.comment}
        </blockquote>
      ))}
    </section>
  );
}
