// Loading screen. 8 second mein load na ho to "फिर से कोशिश करें" dikhta hai, taaki screen khali na atke.
import { useEffect, useState } from "react";

export function BootScreen() {
  const [slow, setSlow] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => setSlow(true), 8000);
    return () => window.clearTimeout(timer);
  }, []);

  return (
    <div className="boot" role="status" aria-live="polite">
      <div>लोड हो रहा है…</div>
      {slow ? (
        <div style={{ marginTop: 16, textAlign: "center" }}>
          <p style={{ margin: "0 0 12px", opacity: 0.8 }}>
            इंटरनेट धीमा लग रहा है। दोबारा कोशिश करें।
          </p>
          <button type="button" onClick={() => window.location.reload()}>
            फिर से कोशिश करें
          </button>
        </div>
      ) : null}
    </div>
  );
}
