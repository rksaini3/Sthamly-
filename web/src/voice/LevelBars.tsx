// Sthamly AI web: mic ke saath awaaz ka level dikhane wali lines (waveform jaisi).
// Har frame par height seedhe DOM mein badalte hain, React re-render nahi hota.
// getLevel har frame par poochha jaata hai; 0 se 1 tak return karna hai.
// dense = composer mein poori chaudai par bahut patli lines; warna chhota gucha.

import { useEffect, useRef } from "react";
import "./LevelBars.css";

export function LevelBars({ getLevel, dense = false }: { getLevel: () => number; dense?: boolean }) {
  const count = dense ? 44 : 5;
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
        // Har line thodi alag: ek sine se lehar, awaaz ke level se scale.
        const wave = 0.5 + 0.5 * Math.abs(Math.sin(t + i * 0.35));
        // Level na mile to bhi halki harkat dikhe (idle); awaaz ho to lines zyada uthti hain.
        const scale = 0.2 + 0.2 * wave + smooth * wave * 0.8;
        el.style.transform = `scaleY(${Math.min(1, scale).toFixed(3)})`;
      });
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, []);

  return (
    <span className={dense ? "level-bars dense" : "level-bars"} aria-hidden="true">
      {Array.from({ length: count }, (_, i) => (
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
