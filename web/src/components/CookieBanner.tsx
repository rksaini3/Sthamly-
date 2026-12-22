// Cookie banner: do vikalp, "sirf zaroori" aur "analytics bhi". Faisla localStorage mein rehta hai.
import { useState } from "react";
import { useLang } from "../lib/langContext";
import { applyAnalyticsConsent, readCookieChoice, writeCookieChoice, type CookieChoice } from "../lib/cookieConsent";

export function CookieBanner() {
  const { lang } = useLang();
  const tx = (hi: string, en: string) => (lang === "en" ? en : hi);
  const [open, setOpen] = useState(() => readCookieChoice() === null);

  if (!open) return null;

  function choose(choice: CookieChoice) {
    writeCookieChoice(choice);
    applyAnalyticsConsent(choice);
    setOpen(false);
  }

  return (
    <div
      role="dialog"
      aria-label={tx("Cookie सहमति", "Cookie consent")}
      style={{
        position: "fixed",
        left: 12,
        right: 12,
        bottom: "max(12px, env(safe-area-inset-bottom, 0px))",
        zIndex: 1000,
        background: "var(--surface, #ffffff)",
        color: "var(--text, #141413)",
        border: "1px solid var(--border, #e4e1d8)",
        borderRadius: 12,
        padding: "12px 14px",
        boxShadow: "0 6px 20px rgba(0,0,0,0.12)",
        maxWidth: 560,
        margin: "0 auto",
      }}
    >
      <p style={{ margin: "0 0 10px", fontSize: 14, lineHeight: 1.5 }}>
        {tx(
          "हम login session के लिए ज़रूरी cookies और localStorage इस्तेमाल करते हैं। Analytics (Google Analytics) के लिए आपकी सहमति लेंगे।",
          "We use essential cookies and localStorage to keep you logged in. We ask your consent for analytics (Google Analytics).",
        )}
      </p>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        <button type="button" onClick={() => choose("essential")} style={{ padding: "8px 12px", borderRadius: 8 }}>
          {tx("सिर्फ़ ज़रूरी", "Essential only")}
        </button>
        <button type="button" onClick={() => choose("all")} style={{ padding: "8px 12px", borderRadius: 8 }}>
          {tx("analytics भी", "Accept analytics too")}
        </button>
      </div>
    </div>
  );
}
