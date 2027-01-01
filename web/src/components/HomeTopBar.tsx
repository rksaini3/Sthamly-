// Sthamly AI web: home screen ka upar wala hissa.
// Baayen: menu aur naam. Daayen: credits + Upgrade wala ek pill, QR (jald aayega), aur nayi baatcheet (sabse aakhir mein).
// Credits ka number /api/billing/status se aata hai. Fail ho to chat nahi rukti, bas "—" dikhta hai.
// Pill par tap karne se chhota popup khulta hai: chat ki seema aur credits kis kaam ke liye hain. "Upgrade" par plan page (/plans).
// Shabd bhasha ke hisaab se badalte hain (lib/uiText.ts).

import type { ReactNode } from "react";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../auth/AuthProvider";
import { fetchBillingStatus, type BillingStatus } from "../api/billing";
import { useLang } from "../lib/langContext";
import { t } from "../lib/uiText";
import { HeaderOverflowMenu } from "./HeaderOverflowMenu";
import "./HomeTopBar.css";

interface HomeTopBarProps {
  onOpenMenu: () => void;
  onNewChat: () => void;
  // QR scanner kholne ke liye. Na mile to button chhupa rehta hai (feature band hai).
  onOpenScanner?: () => void;
  // Share, Export, Project ke buttons. ⋮ menu ke andar click par hi khulte hain. Na mile to ⋮ bhi nahi dikhta.
  exportSlot?: ReactNode;
}

export function HomeTopBar({ onOpenMenu, onNewChat, onOpenScanner, exportSlot }: HomeTopBarProps) {
  const { status, getAccessToken } = useAuth();
  const { lang } = useLang();
  const [billing, setBilling] = useState<BillingStatus | null>(null);

  useEffect(() => {
    if (status !== "signed_in") {
      setBilling(null);
      return;
    }
    let cancelled = false;
    (async () => {
      try {
        const token = await getAccessToken();
        if (!token) return;
        const data = await fetchBillingStatus(token);
        if (!cancelled) setBilling(data);
      } catch {
        // Credits na mile to header chalta rahe; "—" dikhega.
        if (!cancelled) setBilling(null);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [status, getAccessToken]);

  const [pillOpen, setPillOpen] = useState(false);
  const creditsText = billing ? formatCompactCredits(billing.credits.total) : "—";
  const win = billing?.chat_window;
  const resetText = win?.reset_at
    ? new Date(win.reset_at).toLocaleTimeString(lang === "en" ? "en-IN" : "hi-IN", { hour: "2-digit", minute: "2-digit" })
    : null;
  const left = win ? Math.max(0, win.limit - win.used) : null;

  return (
    <div className="htb">
      <div className="htb-row">
        <button
          type="button"
          className="htb-icon-btn"
          onClick={onOpenMenu}
          aria-label={t(lang, "menuOpen")}
        >
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            <line x1="4" y1="7" x2="20" y2="7" />
            <line x1="4" y1="12" x2="20" y2="12" />
            <line x1="4" y1="17" x2="20" y2="17" />
          </svg>
        </button>

        <h1 className="htb-title">Sthamly</h1>

        <div className="htb-pill-wrap">
          <button
            type="button"
            className="htb-pill"
            aria-expanded={pillOpen}
            aria-label={`${t(lang, "creditsLeft")}: ${creditsText}`}
            onClick={() => setPillOpen((o) => !o)}
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <path d="M13 2L3 14h7l-1 8 10-12h-7l1-8z" />
            </svg>
            <span className="htb-pill-credits">{creditsText}</span>
            <span className="htb-pill-divider" aria-hidden="true" />
            <span className="htb-pill-upgrade">{t(lang, "upgrade")}</span>
          </button>
          {pillOpen && (
            <div className="htb-pop" role="dialog" aria-label={lang === "en" ? "Usage" : "उपयोग"}>
              <p className="htb-pop-row">
                <strong>{lang === "en" ? "Chat & agents" : "चैट और एजेंट"}</strong>
                <span>
                  {win
                    ? lang === "en"
                      ? `${left} of ${win.limit} answers left in this 5-hour window`
                      : `इस 5 घंटे में ${win.limit} में से ${left} जवाब बचे हैं`
                    : "—"}
                </span>
                {resetText && (
                  <span className="htb-pop-sub">
                    {lang === "en" ? `Resets around ${resetText}` : `लगभग ${resetText} पर रीसेट होगा`}
                  </span>
                )}
              </p>
              <p className="htb-pop-row">
                <strong>{lang === "en" ? `Credits (${billing ? billing.credits.total.toLocaleString("en-IN") : "—"})` : `क्रेडिट (${billing ? billing.credits.total.toLocaleString("en-IN") : "—"})`}</strong>
                <span>
                  {lang === "en"
                    ? "Only for image, tools, Gmail and live search"
                    : "सिर्फ़ इमेज, टूल, Gmail और लाइव सर्च के लिए"}
                </span>
              </p>
              <Link to="/plans" className="htb-pop-upgrade">
                {lang === "en" ? "See plans" : "प्लान देखें"}
              </Link>
            </div>
          )}
        </div>

        {onOpenScanner && (
          <button
            type="button"
            className="htb-icon-btn htb-icon-right"
            onClick={onOpenScanner}
            title="QR स्कैन करें"
            aria-label="QR स्कैन करें"
          >
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden="true">
              <rect x="3" y="3" width="7" height="7" rx="1" />
              <rect x="14" y="3" width="7" height="7" rx="1" />
              <rect x="3" y="14" width="7" height="7" rx="1" />
              <path d="M14 14h3v3h-3zM20 14v3M14 20h3M20 20h1" />
            </svg>
          </button>
        )}

        <button
          type="button"
          className={onOpenScanner ? "htb-icon-btn" : "htb-icon-btn htb-icon-right"}
          onClick={onNewChat}
          aria-label={t(lang, "newChat")}
          title={t(lang, "newChat")}
        >
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M4 7a3 3 0 0 1 3-3h10a3 3 0 0 1 3 3v10a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3z" />
            <path d="M9.5 14.5l5.6-5.6a1.4 1.4 0 0 1 2 2L11.5 16.5l-2.6.6z" />
          </svg>
        </button>

        {exportSlot && <HeaderOverflowMenu>{exportSlot}</HeaderOverflowMenu>}

      </div>
    </div>
  );
}
// Bade numbers chhote dikhane ke liye: 1999056 -> "20L", 45000 -> "45K".
export function formatCompactCredits(n: number): string {
  const trim = (x: number) => x.toFixed(1).replace(/\.0$/, "");
  if (n >= 10_000_000) return `${trim(n / 10_000_000)}Cr`;
  if (n >= 100_000) return `${trim(n / 100_000)}L`;
  if (n >= 1_000) return `${trim(n / 1_000)}K`;
  return String(n);
}
