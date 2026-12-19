// Sthamly AI web: bolte waqt ek bahti hui lehar (Claude jaisi line). Poori chaudai par, SVG se.
// Har frame par path badalta hai: awaaz na ho to halki lehar, awaaz ho to lehar uthti hai.
// getLevel: 0 se 1. Level na mile to bhi lehar chalti rahti hai.

import { useEffect, useRef } from "react";
import "./LevelWave.css";

export const WAVE_WIDTH = 1000;
export const WAVE_HEIGHT = 40;
const POINTS = 80;

// Lehar ka path. amp 0 se 1; t samay (radian jaisa). Kinare par patli hoti hai.
export function wavePath(amp: number, t: number, width = WAVE_WIDTH, height = WAVE_HEIGHT): string {
  const mid = height / 2;
  const a = Math.max(0, Math.min(1, amp)) * (mid * 0.9);
  const parts: string[] = [];
  for (let i = 0; i <= POINTS; i++) {
    const f = i / POINTS;
    const x = f * width;
    const phase = f * Math.PI * 4;
    const taper = Math.sin(Math.PI * f);
    const y = mid + a * taper * (Math.sin(phase - t) * 0.65 + Math.sin(phase * 2.3 - t * 1.6) * 0.35);
    parts.push(`${i === 0 ? "M" : "L"}${x.toFixed(1)} ${y.toFixed(2)}`);
  }
  return parts.join(" ");
}

export function LevelWave({ getLevel }: { getLevel: () => number }) {
  const pathRef = useRef<SVGPathElement | null>(null);
  const getLevelRef = useRef(getLevel);
  getLevelRef.current = getLevel;

  useEffect(() => {
    let frame = 0;
    let smooth = 0;
    const tick = () => {
      const target = Math.max(0, Math.min(1, getLevelRef.current()));
      smooth = smooth * 0.7 + target * 0.3;
      // Halki idle harkat (0.18) + awaaz se uthaan.
      const amp = 0.18 + 0.82 * smooth;
      pathRef.current?.setAttribute("d", wavePath(amp, performance.now() / 350));
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, []);

  return (
    <svg
      className="level-wave"
      viewBox={`0 0 ${WAVE_WIDTH} ${WAVE_HEIGHT}`}
      preserveAspectRatio="none"
      aria-hidden="true"
      focusable="false"
    >
      <path ref={pathRef} d={wavePath(0.18, 0)} />
    </svg>
  );
}
