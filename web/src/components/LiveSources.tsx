// Sthamly AI web: taaza khoj ke stroth. Jawab ke neeche chhote chips: sirf site ka naam, click par naya tab.
// Nangi URL ya lamba title nahi dikhta. Ek hi site ek baar.

import type { LiveSource } from "../api/client";
import "./LiveSources.css";

interface Props {
  found: boolean;
  sources: LiveSource[];
}

function siteName(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

export function LiveSources({ found, sources }: Props) {
  if (!found) {
    return <p className="live-note">ताज़ा जानकारी नहीं मिली। जवाब पुरानी जानकारी पर आधारित हो सकता है।</p>;
  }

  const seen = new Set<string>();
  const unique = sources.filter((s) => {
    const host = siteName(s.url);
    if (seen.has(host)) return false;
    seen.add(host);
    return true;
  });
  if (unique.length === 0) return null;

  return (
    <div className="live-sources" aria-label="स्रोत">
      <span className="live-label">स्रोत</span>
      {unique.map((s) => (
        <a key={s.url} className="live-chip" href={s.url} target="_blank" rel="noopener noreferrer" title={s.title}>
          {siteName(s.url)}
        </a>
      ))}
    </div>
  );
}
