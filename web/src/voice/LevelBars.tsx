// Sthamly AI web: mic ke saath awaaz ka level dikhane wali chhoti lines (waveform jaisa).
// Har frame par height seedhe DOM mein badalte hain, React re-render nahi hota.
// getLevel har frame par poochha jaata hai; 0 se 1 tak return karna hai.

import { useEffect, useRef } from "react";
import "./LevelBars.css";

const BAR_COUNT = 5;

export function LevelBars({ getLevel }: { getLevel: () => number }) {
  const barRefs = useRef<(HTMLSpanElement | null)[]>([]);
  // Effect ek hi baar chale; latest getLevel ref se milta hai.
  const getLevelRef = useRef(getLevel);
  getLevelRef.current = getLevel;

  useEffect(() => {
    let frame = 0;
    let smooth = 0;
    const tick = () => {
      const target = Math.max(0, Math.min(1, getLevelRef.current()));
      // Upar-neeche jhatke kam karne ke liye thoda smooth.
      smooth = smooth * 0.6 + target * 0.4;
      const t = performance.now() / 120;
      barRefs.current.forEach((el, i) => {
        if (!el) return;
        // Har bar thoda alag: ek sine se wobble, awaaz ke level se scale.
        const wobble = 0.5 + 0.5 * Math.abs(Math.sin(t + i * 1.3));
        // Level na mile to bhi halki harkat dikhti rahe (idle); awaaz ho to bars zyada uthti hain.
        const scale = 0.3 + 0.25 * wobble + smooth * wobble * 0.7;
        el.style.transform = `scaleY(${Math.min(1, scale).toFixed(3)})`;
      });
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, []);

  return (
    <span className="level-bars" aria-hidden="true">
      {Array.from({ length: BAR_COUNT }, (_, i) => (
        <span
          key={i}
          className="level-bar"
          ref={(el) => {
            barRefs.current[i] = el;
          }}
        />
      ))}
    </span>
  );
}
