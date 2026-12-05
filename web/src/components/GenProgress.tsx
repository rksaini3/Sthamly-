// Sthamly AI web: pending jawab ki progress line. Asli % server nahi bhejta, isliye samay ke hisaab se andaaza:
// 95% tak badhta hai, jawab aane par sandesh hi badal jaata hai. Samay dikhta hai taaki pata rahe kaam chal raha hai.

import { useEffect, useState } from "react";
import "./GenProgress.css";

interface Props {
  status: string;
  startedAt?: number;
  estimateMs?: number;
}

export function GenProgress({ status, startedAt, estimateMs }: Props) {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (startedAt === undefined) return;
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [startedAt]);

  if (startedAt === undefined || estimateMs === undefined || estimateMs <= 0) {
    return (
      <div className="gen-status" role="status">
        <span className="gen-dots" aria-hidden="true">
          <i />
          <i />
          <i />
        </span>
        <span>{status}</span>
      </div>
    );
  }

  const elapsed = Math.max(0, now - startedAt);
  const percent = Math.min(95, Math.round((elapsed / estimateMs) * 100));
  const seconds = Math.floor(elapsed / 1000);
  const slow = percent >= 95;

  return (
    <div className="gen-progress" role="status">
      <div className="gp-top">
        <span>{slow ? `${status} (थोड़ा और समय लग रहा है)` : status}</span>
        <span className="gp-num">{percent}% · {seconds} सेकंड</span>
      </div>
      <div className="gp-track" aria-hidden="true">
        <div className="gp-fill" style={{ width: `${percent}%` }} />
      </div>
    </div>
  );
}
