// Sthamly AI web: live search ke stroth (links) aur taareekh. Sirf 🔍 chalu wale jawab ke neeche.

import type { LiveSource } from "../api/client";
import "./LiveSources.css";

interface Props {
  found: boolean;
  sources: LiveSource[];
}

export function LiveSources({ found, sources }: Props) {
  if (!found) {
    return <p className="live-note">ताज़ा जानकारी नहीं मिली। जवाब पुरानी जानकारी पर आधारित हो सकता है।</p>;
  }
  if (sources.length === 0) return null;
  const today = new Date().toLocaleDateString("hi-IN", { day: "numeric", month: "long", year: "numeric" });
  return (
    <div className="live-sources">
      <p className="live-title">🔍 स्रोत <span className="live-date">· खोज की तारीख: {today}</span></p>
      <ol>
        {sources.map((s) => (
          <li key={s.url}>
            <a href={s.url} target="_blank" rel="noopener noreferrer">
              {s.title}
            </a>
          </li>
        ))}
      </ol>
    </div>
  );
}
