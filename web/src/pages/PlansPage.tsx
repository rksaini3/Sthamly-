// Sthamly AI web: plans screen. Teen hisse, jaise telecom ke recharge page par:
//   1. Mahine ke plan (Basic, Pro, Super)
//   2. Booster pack (credits khatam hone par; kabhi expire nahi hote)
//   3. Credits kaise katte hain
// Koi bhi dekh sakta hai. Kharidne ke liye login zaroori. Billing server na chale to page phir bhi khulta hai,
// bas khareed band rehti hai. Credits client par nahi jaate: webhook jorta hai, yahan sirf balance dikhta hai.

import { track } from "../lib/analytics";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../auth/AuthProvider";
import { getReferral, redeemGift, redeemPromo, type ReferralInfo } from "../api/billing";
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
import { useLang } from "../lib/langContext";
import { BOOSTER_COPY, PLAN_COPY, RENEW_EN, plansText } from "../lib/plansText";
import { FREE_PLAN, PAID_PLANS, RENEW_HI, TOPUP_PACKS, type BillingCycle, type PaidPlan, type TopupPack } from "../lib/plans";
import { TeamEnterprisePlans } from "./TeamEnterprisePlans";
import "./PlansPage.css";

// Database ke plan naam -> tier. Basic ka database naam 'plus' hai.
const TIER_OF_DB_PLAN: Record<string, PaidTierId> = { plus: "basic", pro: "pro", super: "super" };


type LoadState = "idle" | "loading" | "ready" | "unavailable";

function messageOf(err: unknown, fallback: string): string {
  return err instanceof Error && err.message ? err.message : fallback;
}

function formatDate(iso: string | null, locale: string): string | null {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  return d.toLocaleDateString(locale, { day: "numeric", month: "long", year: "numeric" });
}

function inr(n: number): string {
  return n.toLocaleString("en-IN");
}

export function PlansPage() {
  const { status, getAccessToken } = useAuth();
  const signedIn = status === "signed_in";
  const { lang } = useLang();
  const tx = plansText(lang);
  const T = tx.t;
  const freeCopy = lang === "en" ? PLAN_COPY.free : { title: FREE_PLAN.title, benefits: FREE_PLAN.benefits };
  // Card ki lines: rozana kharch aur renewal cycle ke hisaab se badalti hain (monthly / yearly).
  const planCopy = (plan: PaidPlan, cycle: BillingCycle) => {
    if (lang === "en") {
      const c = PLAN_COPY[plan.id];
      return {
        title: c.title,
        lines: [c.daily[cycle], ...c.benefits, c.agentLine, RENEW_EN[cycle]],
      };
    }
    return {
      title: plan.title,
      lines: [plan.daily[cycle], ...plan.benefits, plan.agentLine, RENEW_HI[cycle]],
    };
  };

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
  const [giftCode, setGiftCode] = useState("");
  const [giftResult, setGiftResult] = useState<{ ok: boolean; text: string } | null>(null);
  const [giftBusy, setGiftBusy] = useState(false);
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
  const renewal =
    billing !== null && hasLiveSub ? formatDate(billing.current_period_end, lang === "en" ? "en-IN" : "hi-IN") : null;
  const statusNote =
    billing?.subscription_status === "cancelled"
      ? T("cancelled")
      : billing?.subscription_status === "past_due"
        ? T("pastDue")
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
      if (!token) throw new Error(T("needLogin"));
      const res = await redeemPromo(token, promoCode);
      setPromoResult({ ok: res.status === "ok", text: res.message });
      if (res.status === "ok") {
        setPromoCode("");
        void refresh();
      }
    } catch (err) {
      setPromoResult({ ok: false, text: err instanceof Error ? err.message : T("couponFail") });
    } finally {
      setPromoBusy(false);
    }
  }

  async function handleGift(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    if (giftBusy || giftCode.trim().length < 3) return;
    setGiftBusy(true);
    setGiftResult(null);
    try {
      const token = await getAccessToken();
      if (!token) throw new Error(T("needLogin"));
      const res = await redeemGift(token, giftCode);
      setGiftResult({ ok: res.status === "ok", text: res.message });
      if (res.status === "ok") {
        setGiftCode("");
        void refresh();
      }
    } catch (err) {
      setGiftResult({ ok: false, text: err instanceof Error ? err.message : T("giftFail") });
    } finally {
      setGiftBusy(false);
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
    track("plan_select", { item: key });
    try {
      const token = await getAccessToken();
      if (!token) {
        setActionError(T("needLogin"));
        return;
      }
      track("payment_start", { item: key });
      const result = await run(token);
      if (result === "paid") {
        // Razorpay ne payment poori batayi (credits webhook ke baad aate hain). Plan ka naam GA mein nahi jaata.
        track("purchase", { currency: "INR" });
        setNotice(T("paid"));
        // Credits webhook ke baad aate hain: kuch baar status phir check karo (UI ko rokte nahi).
        void (async () => {
          for (let i = 0; i < 4; i++) {
            await loadStatus();
            await new Promise((r) => setTimeout(r, 3000));
          }
        })();
      }
    } catch (err) {
      setActionError(messageOf(err, T("genericError")));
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
          {T("loginCta")}
        </Link>
      );
    }
    if (loadState === "idle" || loadState === "loading") {
      return (
        <button type="button" className="pp-btn" disabled>
          {T("loading")}
        </button>
      );
    }
    if (billing === null) {
      return (
        <button type="button" className="pp-btn" disabled>
          {T("soon")}
        </button>
      );
    }
    if (liveTier === plan.id) {
      return (
        <button type="button" className="pp-btn" disabled>
          {T("currentPlan")}
        </button>
      );
    }
    if (hasLiveSub) {
      // Button chalu rehta hai: click par saaf sandesh dikhta hai (dead button nahi).
      return (
        <button
          type="button"
          className="pp-btn"
          onClick={() => {
            setActionError(null);
            setNotice(T("changeSoonInfo"));
          }}
        >
          {T("changeSoon")}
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
        {busy === key ? T("opening") : T("takePlan")}
      </button>
    );
  }

  // Booster pack ka button.
  function packAction(pack: TopupPack) {
    if (!signedIn) {
      return (
        <Link to="/login" className="pp-btn pp-btn-primary">
          {T("loginCta")}
        </Link>
      );
    }
    if (loadState === "idle" || loadState === "loading") {
      return (
        <button type="button" className="pp-btn" disabled>
          {T("loading")}
        </button>
      );
    }
    if (billing === null) {
      return (
        <button type="button" className="pp-btn" disabled>
          {T("soon")}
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
          placeholder={T("couponPlaceholder")}
          aria-label={T("couponAria")}
          autoCapitalize="characters"
          maxLength={40}
        />
        <button
          type="button"
          className="pp-btn pp-btn-primary"
          disabled={busy !== null}
          onClick={() => void purchase(key, (token) => buyTopup(token, packId, boosterCoupon))}
        >
          {busy === key ? T("opening") : T("buy")}
        </button>
      </>
    );
  }

  return (
    <div className="pp-page">
      <header className="pp-head">
        <Link to="/chat" className="pp-back">
          {T("back")}
        </Link>
        <h1>{T("title")}</h1>
        <p>{T("intro")}</p>
      </header>

      <section className="pp-promo" aria-labelledby="pp-gift-title">
        <h2 id="pp-gift-title" className="pp-h2">{T("giftTitle")}</h2>
        <p className="pp-note">{T("giftNote")}</p>
        {signedIn ? (
          <form className="pp-promo-form" onSubmit={(e) => void handleGift(e)} noValidate>
            <input
              type="text"
              className="pp-coupon"
              value={giftCode}
              onChange={(e) => setGiftCode(e.target.value)}
              placeholder={T("giftPlaceholder")}
              aria-label={T("giftAria")}
              autoCapitalize="characters"
              maxLength={32}
              disabled={giftBusy}
            />
            <button type="submit" className="pp-btn pp-btn-primary" disabled={giftBusy || giftCode.trim().length < 3}>
              {giftBusy ? T("giftChecking") : T("giftApply")}
            </button>
          </form>
        ) : (
          <Link to="/login" className="pp-btn pp-btn-primary">
            {T("promoLoginCta")}
          </Link>
        )}
        {giftResult && (
          <p className={giftResult.ok ? "pp-notice" : "pp-error"} role={giftResult.ok ? "status" : "alert"}>
            {giftResult.text}
          </p>
        )}
      </section>


      {signedIn && loadState === "ready" && billing !== null && (
        <section className="pp-balance" aria-labelledby="pp-balance-title">
          <h2 id="pp-balance-title" className="pp-h2">
            {T("balanceTitle")}
          </h2>
          <p className="pp-balance-total">
            <strong>{inr(billing.credits.total)}</strong>{T("creditsLeft")}
          </p>
          <ul className="pp-balance-list">
            <li>
              {T("planPart")}: {inr(billing.credits.plan)}
              {renewal && tx.resetOn(renewal)}
            </li>
            <li>
              {T("boosterPart")}: {inr(billing.credits.topup)} {T("neverExpire")}
            </li>
          </ul>
          <p className="pp-note">
            {T("planLabel")}: {tx.planName(billing.plan)}
            {statusNote}
          </p>
          <button
            type="button"
            className="pp-btn pp-btn-small"
            disabled={busy !== null}
            onClick={() => void refresh()}
          >
            {busy === "refresh" ? T("refreshing") : T("refreshBalance")}
          </button>
        </section>
      )}

      {signedIn && loadState === "unavailable" && (
        <section className="pp-info" role="status">
          <p>{T("unavailable")}</p>
          <button type="button" className="pp-btn pp-btn-small" onClick={() => void loadStatus()}>
            {T("retry")}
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
          <h2 id="pp-plans-title">{T(cycle === "yearly" ? "yearlyTitle" : "monthlyTitle")}</h2>
          <p>{T(cycle === "yearly" ? "yearlyIntro" : "monthlyIntro")}</p>
        </div>
        <section className="pp-promo" aria-labelledby="pp-promo-title">
          <h2 id="pp-promo-title" className="pp-h2">{T("promoTitle")}</h2>
          <p className="pp-note">{T("promoNote")}</p>
          {signedIn ? (
            <form className="pp-promo-form" onSubmit={(e) => void handleRedeem(e)} noValidate>
              <input
                type="text"
                className="pp-coupon"
                value={promoCode}
                onChange={(e) => setPromoCode(e.target.value)}
                placeholder={T("promoPlaceholder")}
                aria-label={T("promoAria")}
                autoCapitalize="characters"
                maxLength={32}
                disabled={promoBusy}
              />
              <button type="submit" className="pp-btn pp-btn-primary" disabled={promoBusy || promoCode.trim().length < 3}>
                {promoBusy ? T("promoChecking") : T("promoApply")}
              </button>
            </form>
          ) : (
            <Link to="/login" className="pp-btn pp-btn-primary">
              {T("promoLoginCta")}
            </Link>
          )}
          {promoResult && (
            <p className={promoResult.ok ? "pp-notice" : "pp-error"} role={promoResult.ok ? "status" : "alert"}>
              {promoResult.text}
            </p>
          )}
        </section>
          <div className="pp-cycle" role="group" aria-label={T("billingAria")}>
            <button
              type="button"
              className={cycle === "monthly" ? "pp-btn pp-btn-small pp-btn-primary" : "pp-btn pp-btn-small"}
              aria-pressed={cycle === "monthly"}
              onClick={() => setCycle("monthly")}
            >
              {T("monthly")}
            </button>
            <button
              type="button"
              className={cycle === "yearly" ? "pp-btn pp-btn-small pp-btn-primary" : "pp-btn pp-btn-small"}
              aria-pressed={cycle === "yearly"}
              onClick={() => setCycle("yearly")}
            >
              {T("yearly")}
            </button>
          </div>
        <div className="pp-grid">
          <article className="pp-card">
            <h3>{freeCopy.title}</h3>
            <p className="pp-price">
              ₹0 <small>{T("forever")}</small>
            </p>
            <p className="pp-credits">{T("freeCredits")}</p>
            <ul className="pp-list">
              {freeCopy.benefits.map((b) => (
                <li key={b}>{b}</li>
              ))}
            </ul>
            <div className="pp-card-foot">
              <button type="button" className="pp-btn" disabled>
                {hasLiveSub ? T("subActive") : T("currentPlan")}
              </button>
            </div>
          </article>


          {PAID_PLANS.map((plan) => (
            <article key={plan.id} className={plan.featured ? "pp-card pp-card-featured" : "pp-card"}>
              {plan.featured && <span className="pp-badge">{T("popular")}</span>}
              <h3>{planCopy(plan, cycle).title}</h3>
              <p className="pp-price">
                {cycle === "yearly" ? (
                  <>
                    ₹{inr(plan.priceYearlyInr)} <small>{T("perYear")}</small>
                  </>
                ) : (
                  <>
                    ₹{inr(plan.priceInr)} <small>{T("perMonth")}</small>
                  </>
                )}
              </p>
              <p className="pp-credits">{tx.creditsPerMonth(inr(plan.monthlyCredits))}</p>
              <ul className="pp-list">
                {planCopy(plan, cycle).lines.map((b) => (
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
          <h2 id="pp-topup-title">{T("boosterTitle")}</h2>
          <p>{T("boosterIntro")}</p>
        </div>
        <ul className="pp-rows">
          {packs.map((p) => (
            <li key={p.id} className="pp-row">
              <div className="pp-row-main">
                <strong>{lang === "en" ? BOOSTER_COPY.title : p.title}</strong>
                <span>{lang === "en" ? BOOSTER_COPY.note : p.note}</span>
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
          <p>{tx.inviteBody(referral?.reward_credits ?? 300)}</p>
        </div>
        {!signedIn ? (
          <Link to="/login" className="pp-btn">
            {T("loginCta")}
          </Link>
        ) : referral === null ? (
          <p className="pp-note">{T("inviteLoading")}</p>
        ) : (
          <div className="pp-invite">
            <p>
              {T("inviteCode")} <strong>{referral.code}</strong>
            </p>
            <p className="pp-invite-link">{referral.link}</p>
            <button type="button" className="pp-btn pp-btn-small" onClick={() => void copyInviteLink()}>
              {linkCopied ? T("copied") : T("copyLink")}
            </button>
          </div>
        )}
      </section>

      <section className="pp-section" aria-labelledby="pp-rules-title">
        <div className="pp-section-head">
          <h2 id="pp-rules-title">{T("rulesTitle")}</h2>
        </div>
        <ul className="pp-rows">
          <li className="pp-row">
            <div className="pp-row-main">
              <strong>{T("chatReply")}</strong>
              <span>{T("perReply")}</span>
            </div>
            <span className="pp-row-price">{T("oneCredit")}</span>
          </li>
          <li className="pp-row">
            <div className="pp-row-main">
              <strong>{T("liveSearch")}</strong>
              <span>{T("liveSearchNote")}</span>
            </div>
            <span className="pp-row-price">{T("liveSearchPrice")}</span>
          </li>
          <li className="pp-row">
            <div className="pp-row-main">
              <strong>{T("imageMake")}</strong>
              <span>{T("perImage")}</span>
            </div>
            <span className="pp-row-price">{T("twentyFiveCredits")}</span>
          </li>
        </ul>
        <p className="pp-note">{T("rulesNote")}</p>
      </section>

      <TeamEnterprisePlans />

      {!signedIn && (
        <p className="pp-login">
          {T("loginLead")} <Link to="/login">{T("loginCta")}</Link>{T("loginEnd")}
        </p>
      )}
      <PolicyLinks />
    </div>
  );
}