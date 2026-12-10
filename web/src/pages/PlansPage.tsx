// Sthamly AI web: plans screen. Teen hisse, jaise telecom ke recharge page par:
//   1. Mahine ke plan (Basic, Pro, Super)
//   2. Booster pack (credits khatam hone par; kabhi expire nahi hote)
//   3. Credits kaise katte hain
// Koi bhi dekh sakta hai. Kharidne ke liye login zaroori. Billing server na chale to page phir bhi khulta hai,
// bas khareed band rehti hai. Credits client par nahi jaate: webhook jorta hai, yahan sirf balance dikhta hai.

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../auth/AuthProvider";
import { getReferral, redeemPromo, type ReferralInfo } from "../api/billing";
import {
  buySubscription,
  buyTopup,
  fetchBillingStatus,
  type BillingStatus,
  type CheckoutResult,
  type PaidTierId,
  type TopupPackId,
} from "../api/billing";
import { PolicyLinks } from "../components/PolicyLinks";
import { FREE_PLAN, PAID_PLANS, TOPUP_PACKS, type BillingCycle, type PaidPlan, type TopupPack } from "../lib/plans";
import "./PlansPage.css";

// Database ke plan naam -> tier. Basic ka database naam 'plus' hai.
const TIER_OF_DB_PLAN: Record<string, PaidTierId> = { plus: "basic", pro: "pro", super: "super" };
const PLAN_NAME: Record<string, string> = { free: "फ़्री", plus: "बेसिक", pro: "प्रो", super: "सुपर" };

// Balance load na ho: sirf saaf vakya. Raw server error kabhi nahi dikhta.
const UNAVAILABLE_TEXT = "बैलेंस और खरीदारी अभी उपलब्ध नहीं है।";

type LoadState = "idle" | "loading" | "ready" | "unavailable";

function messageOf(err: unknown): string {
  return err instanceof Error && err.message ? err.message : "कुछ गड़बड़ हो गई। कृपया दोबारा कोशिश करें।";
}

function formatDate(iso: string | null): string | null {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  return d.toLocaleDateString("hi-IN", { day: "numeric", month: "long", year: "numeric" });
}

function inr(n: number): string {
  return n.toLocaleString("en-IN");
}

export function PlansPage() {
  const { status, getAccessToken } = useAuth();
  const signedIn = status === "signed_in";

  const [billing, setBilling] = useState<BillingStatus | null>(null);
  const [loadState, setLoadState] = useState<LoadState>("idle");
  // Ek waqt mein ek hi kharid (busy ka key batata hai kaun sa button chal raha hai).
  const [busy, setBusy] = useState<string | null>(null);
  // Booster ke liye kupon (optional). Server hi check karta hai; yahan sirf jo user ne likha wahi jaata hai.
  const [boosterCoupon, setBoosterCoupon] = useState("");
  // Founder kupon: user ka likha code, server ka jawab, aur busy state.
  const [promoCode, setPromoCode] = useState("");
  const [promoResult, setPromoResult] = useState<{ ok: boolean; text: string } | null>(null);
  const [promoBusy, setPromoBusy] = useState(false);
  // Invite & Earn: user ka code aur link. Sirf login ke baad.
  const [referral, setReferral] = useState<ReferralInfo | null>(null);
  const [linkCopied, setLinkCopied] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  // Plan ka cycle: mahina ya saal. Default mahina.
  const [cycle, setCycle] = useState<BillingCycle>("monthly");

  const loadStatus = useCallback(async (): Promise<void> => {
    const token = await getAccessToken();
    if (!token) {
      setLoadState("idle");
      return;
    }
    setLoadState("loading");
    try {
      setBilling(await fetchBillingStatus(token));
      setLoadState("ready");
    } catch {
      setBilling(null);
      setLoadState("unavailable");
    }
  }, [getAccessToken]);

  useEffect(() => {
    if (signedIn) {
      void loadStatus();
    } else {
      setBilling(null);
      setLoadState("idle");
    }
  }, [signedIn, loadStatus]);

  const hasLiveSub =
    billing !== null &&
    loadState === "ready" &&
    (billing.subscription_status === "active" || billing.subscription_status === "past_due");
  const liveTier: PaidTierId | null =
    billing !== null && hasLiveSub ? (TIER_OF_DB_PLAN[billing.plan] ?? null) : null;
  const renewal = billing !== null && hasLiveSub ? formatDate(billing.current_period_end) : null;
  const statusNote =
    billing?.subscription_status === "cancelled"
      ? " · सब्सक्रिप्शन रद्द"
      : billing?.subscription_status === "past_due"
        ? " · भुगतान बाकी है"
        : "";

  // Login ke baad invite code ek baar lo. Fail hone par card "लोड हो रहा है" hi rehta hai, page nahi tootta.
  useEffect(() => {
    if (!signedIn) return;
    let active = true;
    void (async () => {
      try {
        const token = await getAccessToken();
        if (!token) return;
        const info = await getReferral(token);
        if (active) setReferral(info);
      } catch {
        // Invite card ka data na aaye to bhi baaki page chalta hai.
      }
    })();
    return () => {
      active = false;
    };
  }, [signedIn, getAccessToken]);

  async function handleRedeem(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    if (promoBusy || promoCode.trim().length < 3) return;
    setPromoBusy(true);
    setPromoResult(null);
    try {
      const token = await getAccessToken();
      if (!token) throw new Error("पहले लॉग-इन करें।");
      const res = await redeemPromo(token, promoCode);
      setPromoResult({ ok: res.status === "ok", text: res.message });
      if (res.status === "ok") {
        setPromoCode("");
        void refresh();
      }
    } catch (err) {
      setPromoResult({ ok: false, text: err instanceof Error ? err.message : "कूपन नहीं लग पाया। दोबारा कोशिश करें।" });
    } finally {
      setPromoBusy(false);
    }
  }

  async function copyInviteLink(): Promise<void> {
    if (!referral) return;
    try {
      await navigator.clipboard.writeText(referral.link);
      setLinkCopied(true);
    } catch {
      // Clipboard band ho to user link khud select kar le (link neeche dikhta hai).
    }
  }

  // Ek hi booster pack, sabhi user ke liye.
  const packs: readonly TopupPack[] = TOPUP_PACKS;

  async function purchase(key: string, run: (token: string) => Promise<CheckoutResult>): Promise<void> {
    setNotice(null);
    setActionError(null);
    setBusy(key);
    try {
      const token = await getAccessToken();
      if (!token) {
        setActionError("पहले लॉग-इन करें।");
        return;
      }
      const result = await run(token);
      if (result === "paid") {
        setNotice("भुगतान हो गया। क्रेडिट कुछ ही देर में जुड़ जाएँगे। नीचे 'बैलेंस ताज़ा करें' दबाएँ।");
        await loadStatus();
      }
    } catch (err) {
      setActionError(messageOf(err));
    } finally {
      setBusy(null);
    }
  }

  async function refresh(): Promise<void> {
    setBusy("refresh");
    try {
      await loadStatus();
    } finally {
      setBusy(null);
    }
  }

  // Mahine ke plan ka button. Har haal mein ek hi jagah tay hota hai.
  function planAction(plan: PaidPlan) {
    if (!signedIn) {
      return (
        <Link to="/login" className="pp-btn pp-btn-primary">
          लॉग-इन करें
        </Link>
      );
    }
    if (loadState === "idle" || loadState === "loading") {
      return (
        <button type="button" className="pp-btn" disabled>
          लोड हो रहा है…
        </button>
      );
    }
    if (billing === null) {
      return (
        <button type="button" className="pp-btn" disabled>
          जल्द उपलब्ध
        </button>
      );
    }
    if (liveTier === plan.id) {
      return (
        <button type="button" className="pp-btn" disabled>
          आपका मौजूदा प्लान
        </button>
      );
    }
    if (hasLiveSub) {
      return (
        <button type="button" className="pp-btn" disabled>
          प्लान बदलना जल्द
        </button>
      );
    }
    const key = `sub-${plan.id}-${cycle}`;
    return (
      <button
        type="button"
        className={plan.featured ? "pp-btn pp-btn-primary" : "pp-btn"}
        disabled={busy !== null}
        onClick={() => void purchase(key, (token) => buySubscription(token, plan.id, cycle))}
      >
        {busy === key ? "खुल रहा है…" : "यह प्लान लें"}
      </button>
    );
  }

  // Booster pack ka button.
  function packAction(pack: TopupPack) {
    if (!signedIn) {
      return (
        <Link to="/login" className="pp-btn pp-btn-primary">
          लॉग-इन करें
        </Link>
      );
    }
    if (loadState === "idle" || loadState === "loading") {
      return (
        <button type="button" className="pp-btn" disabled>
          लोड हो रहा है…
        </button>
      );
    }
    if (billing === null) {
      return (
        <button type="button" className="pp-btn" disabled>
          जल्द उपलब्ध
        </button>
      );
    }
    const packId = pack.id as TopupPackId;
    const key = `topup-${packId}`;
    return (
      <>
        <input
          type="text"
          className="pp-coupon"
          value={boosterCoupon}
          onChange={(e) => setBoosterCoupon(e.target.value)}
          placeholder="कूपन कोड (अगर हो)"
          aria-label="कूपन कोड"
          autoCapitalize="characters"
          maxLength={40}
        />
        <button
          type="button"
          className="pp-btn pp-btn-primary"
          disabled={busy !== null}
          onClick={() => void purchase(key, (token) => buyTopup(token, packId, boosterCoupon))}
        >
          {busy === key ? "खुल रहा है…" : "खरीदें"}
        </button>
      </>
    );
  }

  return (
    <div className="pp-page">
      <header className="pp-head">
        <Link to="/chat" className="pp-back">
          ← चैट पर वापस
        </Link>
        <h1>प्लान और टॉपअप</h1>
        <p>
          हर महीने का प्लान, या ज़रूरत पड़ने पर बूस्टर। प्लान के क्रेडिट हर महीने रीसेट होते हैं, बूस्टर के कभी expire नहीं होते।
        </p>
      </header>

      <section className="pp-promo" aria-labelledby="pp-promo-title">
        <h2 id="pp-promo-title" className="pp-h2">कूपन कोड लगाएं</h2>
        <p className="pp-note">Have a promo code? यहाँ लिखें।</p>
        {signedIn ? (
          <form className="pp-promo-form" onSubmit={(e) => void handleRedeem(e)} noValidate>
            <input
              type="text"
              className="pp-coupon"
              value={promoCode}
              onChange={(e) => setPromoCode(e.target.value)}
              placeholder="कोड लिखें"
              aria-label="प्रोमो कोड"
              autoCapitalize="characters"
              maxLength={32}
              disabled={promoBusy}
            />
            <button type="submit" className="pp-btn pp-btn-primary" disabled={promoBusy || promoCode.trim().length < 3}>
              {promoBusy ? "जाँच हो रही है…" : "लगाएँ"}
            </button>
          </form>
        ) : (
          <Link to="/login" className="pp-btn pp-btn-primary">
            लॉग-इन करके कूपन लगाएं
          </Link>
        )}
        {promoResult && (
          <p className={promoResult.ok ? "pp-notice" : "pp-error"} role={promoResult.ok ? "status" : "alert"}>
            {promoResult.text}
          </p>
        )}
      </section>

      {signedIn && loadState === "ready" && billing !== null && (
        <section className="pp-balance" aria-labelledby="pp-balance-title">
          <h2 id="pp-balance-title" className="pp-h2">
            आपका बैलेंस
          </h2>
          <p className="pp-balance-total">
            <strong>{inr(billing.credits.total)}</strong> क्रेडिट बचे
          </p>
          <ul className="pp-balance-list">
            <li>
              प्लान से: {inr(billing.credits.plan)}
              {renewal && ` (${renewal} को रीसेट)`}
            </li>
            <li>बूस्टर से: {inr(billing.credits.topup)} (कभी expire नहीं)</li>
          </ul>
          <p className="pp-note">
            प्लान: {PLAN_NAME[billing.plan] ?? billing.plan}
            {statusNote}
          </p>
          <button
            type="button"
            className="pp-btn pp-btn-small"
            disabled={busy !== null}
            onClick={() => void refresh()}
          >
            {busy === "refresh" ? "ताज़ा हो रहा है…" : "बैलेंस ताज़ा करें"}
          </button>
        </section>
      )}

      {signedIn && loadState === "unavailable" && (
        <section className="pp-info" role="status">
          <p>{UNAVAILABLE_TEXT}</p>
          <button type="button" className="pp-btn pp-btn-small" onClick={() => void loadStatus()}>
            फिर से कोशिश करें
          </button>
        </section>
      )}

      {notice && (
        <p className="pp-notice" role="status">
          {notice}
        </p>
      )}
      {actionError && (
        <p className="pp-error" role="alert">
          {actionError}
        </p>
      )}

      <section className="pp-section" aria-labelledby="pp-plans-title">
        <div className="pp-section-head">
          <h2 id="pp-plans-title">मासिक प्लान</h2>
          <p>हर महीने अपने-आप नवीनीकरण। कभी भी रद्द करें।</p>
        </div>
          <div className="pp-cycle" role="group" aria-label="बिलिंग का तरीका">
            <button
              type="button"
              className={cycle === "monthly" ? "pp-btn pp-btn-small pp-btn-primary" : "pp-btn pp-btn-small"}
              aria-pressed={cycle === "monthly"}
              onClick={() => setCycle("monthly")}
            >
              मासिक
            </button>
            <button
              type="button"
              className={cycle === "yearly" ? "pp-btn pp-btn-small pp-btn-primary" : "pp-btn pp-btn-small"}
              aria-pressed={cycle === "yearly"}
              onClick={() => setCycle("yearly")}
            >
              सालाना (2 महीने फ्री)
            </button>
          </div>
        <div className="pp-grid">
          <article className="pp-card">
            <h3>{FREE_PLAN.title}</h3>
            <p className="pp-price">
              ₹0 <small>हमेशा</small>
            </p>
            <p className="pp-credits">रोज़ की सीमा तक चैट और बनाना</p>
            <ul className="pp-list">
              {FREE_PLAN.benefits.map((b) => (
                <li key={b}>{b}</li>
              ))}
            </ul>
            <div className="pp-card-foot">
              <button type="button" className="pp-btn" disabled>
                {hasLiveSub ? "सब्सक्रिप्शन चालू है" : "आपका मौजूदा प्लान"}
              </button>
            </div>
          </article>


          {PAID_PLANS.map((plan) => (
            <article key={plan.id} className={plan.featured ? "pp-card pp-card-featured" : "pp-card"}>
              {plan.featured && <span className="pp-badge">सबसे लोकप्रिय</span>}
              <h3>{plan.title}</h3>
              <p className="pp-price">
                {cycle === "yearly" ? (
                  <>
                    ₹{inr(plan.priceYearlyInr)} <small>/ साल</small>
                  </>
                ) : (
                  <>
                    ₹{inr(plan.priceInr)} <small>/ महीना</small>
                  </>
                )}
              </p>
              <p className="pp-credits">{inr(plan.monthlyCredits)} क्रेडिट / महीना</p>
              <ul className="pp-list">
                {plan.benefits.map((b) => (
                  <li key={b}>{b}</li>
                ))}
              </ul>
              <div className="pp-card-foot">{planAction(plan)}</div>
            </article>
          ))}
        </div>
      </section>

      <section className="pp-section" aria-labelledby="pp-topup-title">
        <div className="pp-section-head">
          <h2 id="pp-topup-title">बूस्टर पैक (टॉपअप)</h2>
          <p>प्लान के क्रेडिट खत्म हो जाएँ तो। बूस्टर के क्रेडिट कभी expire नहीं होते।</p>
        </div>
        <ul className="pp-rows">
          {packs.map((p) => (
            <li key={p.id} className="pp-row">
              <div className="pp-row-main">
                <strong>{p.title}</strong>
                <span>{p.note}</span>
              </div>
              <span className="pp-row-price">₹{inr(p.priceInr)}</span>
              <div className="pp-row-btn">{packAction(p)}</div>
            </li>
          ))}
        </ul>
      </section>

      <section className="pp-section" aria-labelledby="pp-invite-title">
        <div className="pp-section-head">
          <h2 id="pp-invite-title">Invite & Earn</h2>
          <p>
            दोस्त आपके लिंक से जुड़े और अपना मोबाइल नंबर पक्का करे, तो आप दोनों को {referral?.reward_credits ?? 300} बूस्टर
            क्रेडिट मिलेंगे। ये कभी expire नहीं होते।
          </p>
        </div>
        {!signedIn ? (
          <Link to="/login" className="pp-btn">
            लॉग-इन करें
          </Link>
        ) : referral === null ? (
          <p className="pp-note">लिंक लोड हो रहा है…</p>
        ) : (
          <div className="pp-invite">
            <p>
              आपका कोड: <strong>{referral.code}</strong>
            </p>
            <p className="pp-invite-link">{referral.link}</p>
            <button type="button" className="pp-btn pp-btn-small" onClick={() => void copyInviteLink()}>
              {linkCopied ? "लिंक कॉपी हो गया" : "लिंक कॉपी करें"}
            </button>
          </div>
        )}
      </section>

      <section className="pp-section" aria-labelledby="pp-rules-title">
        <div className="pp-section-head">
          <h2 id="pp-rules-title">क्रेडिट कैसे खर्च होते हैं</h2>
        </div>
        <ul className="pp-rows">
          <li className="pp-row">
            <div className="pp-row-main">
              <strong>चैट का जवाब</strong>
              <span>हर जवाब पर</span>
            </div>
            <span className="pp-row-price">1 क्रेडिट</span>
          </li>
          <li className="pp-row">
            <div className="pp-row-main">
              <strong>तस्वीर बनाना</strong>
              <span>हर तस्वीर पर</span>
            </div>
            <span className="pp-row-price">30 क्रेडिट</span>
          </li>
        </ul>
        <p className="pp-note">
          पहले प्लान के क्रेडिट लगते हैं, फिर बूस्टर के। जवाब या तस्वीर मिलने पर ही क्रेडिट कटते हैं।
        </p>
      </section>

      {!signedIn && (
        <p className="pp-login">
          खरीदने के लिए <Link to="/login">लॉग-इन करें</Link>।
        </p>
      )}
      <PolicyLinks />
    </div>
  );
}