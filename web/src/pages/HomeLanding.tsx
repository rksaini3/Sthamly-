// Sthamly: "/" (Hindi) aur "/en" (English) ka homepage. Sirf wo log dekhte hain jo login nahi hain (signed-in user seedha /chat par jaata hai).
// Layout: hero, login card, kaam ke agent, plans (Team/Enterprise par "Contact sales"), FAQ, footer. Sthamly ka apna brand.

import { PublicAppReviews } from "../components/PublicAppReviews";
import { Suspense, lazy, useState } from "react";
import { Link } from "react-router-dom";
const TeamEnterprisePlans = lazy(() => import("./TeamEnterprisePlans").then((m) => ({ default: m.TeamEnterprisePlans })));
import type { Lang } from "../lib/seo";
import "./HomeLanding.css";

const COMMUNITY_URL = "https://chat.whatsapp.com/CIU5GtV0Ygb4LFfah00GCr";

const T = {
  hi: {
    login: "लॉग-इन",
    navPlans: "प्लान",
    navFaq: "सवाल-जवाब",
    h1: "Sthamly — Your AI Agent, Just a Name Away.",
    lead: "अपना AI एजेंट बनाएँ, अपने ऐप जोड़ें और हिंदी, हिंग्लिश या English में काम करवाएँ।",
    cardTitle: "शुरू करें",
    google: "Google से जारी रखें",
    email: "ईमेल से जारी रखें",
    or: "या",
    agentsH2: "आपके काम के लिए एजेंट",
    agents: [

      { t: "सामान्य", d: "कोई भी सवाल, ख़त का ड्राफ़्ट, रोज़ की ख़बर" },
      { t: "अपना एजेंट", d: "अपनी ज़रूरत के हिसाब से अपना एजेंट बनाएँ" },
    ],
    plansH2: "प्लान",
    plansLead: "रोज़ का ख़र्च कम, काम ज़्यादा। भुगतान और क्रेडिट की पूरी जानकारी प्लान पेज पर है।",
    perMonth: "/ महीना",
    free: { t: "फ़्री", p: "₹0", d: "शुरू करने के लिए", cta: "मुफ़्त शुरू करें" },
    plans: [
      { t: "बेसिक", p: "₹299", d: "रोज़ के छोटे काम", cta: "बेसिक चुनें", pts: ["रोज़ ₹10 से कम", "हर तस्वीर लगभग ₹10 से कम में"] },
      { t: "प्रो", p: "₹499", d: "सबसे लोकप्रिय, रोज़ का काम", cta: "प्रो चुनें", pop: true, pts: ["रोज़ ₹17 से कम", "हर तस्वीर लगभग ₹5 से कम में"] },
      { t: "सुपर", p: "₹1,499", d: "ज़्यादा काम, ज़्यादा क्रेडिट", cta: "सुपर चुनें", pts: ["रोज़ ₹50 से कम", "हर तस्वीर लगभग ₹4 से कम में"] },
    ],
    enterprise: { t: "टीम और एंटरप्राइज़", d: "टीम या बड़े व्यापार के लिए। हमसे सीधे बात करें।", cta: "Sales से बात करें" },
    faqH2: "अक्सर पूछे सवाल",
    faq: [
      { q: "बिना प्रॉम्प्ट के कैसे चलता है?", a: "बस सीधा सवाल या काम लिखें, जैसे आप दुकान पर बोलते हैं। Sthamly अपने-आप सही एजेंट और टूल चुन लेता है।" },
      { q: "क्या ये हिंदी में चलता है?", a: "हाँ। हिंदी, हिंग्लिश और English तीनों में। ऊपर से भाषा बदलने पर पूरा पेज भी बदल जाता है।" },
      { q: "क्या बिना लॉग-इन के इस्तेमाल कर सकते हैं?", a: "कुछ सुविधाएँ बिना लॉग-इन के चलती हैं। खाता बनाने पर चैट और क्रेडिट आपके साथ रहते हैं।" },
      { q: "भुगतान कैसे होता है?", a: "प्लान पेज पर UPI या कार्ड से भुगतान होता है। क्रेडिट की जानकारी वहीं दी गई है।" },
    ],
    faqMore: "और सवाल",
    footer: { privacy: "गोपनीयता", terms: "शर्तें", refund: "रिफ़ंड", contact: "संपर्क", blog: "ब्लॉग", community: "WhatsApp कम्युनिटी" },
    switchTo: "Read this page in English",
    switchPath: "/en",
    faqPath: "/faq",
  },
  en: {
    login: "Log in",
    navPlans: "Plans",
    navFaq: "FAQ",
    h1: "Your AI Agent. Your Work. Made Simple.",
    lead: "Sthamly is an AI agent platform for everyday work. Users can create their own agent and use it in Hindi, Hinglish or English.",
    cardTitle: "Get started",
    google: "Continue with Google",
    email: "Continue with email",
    or: "OR",
    agentsH2: "Agents for your work",
    agents: [
      { t: "General", d: "Any question, letter drafts, daily news" },
      { t: "Your own agent", d: "Create a custom agent for your own work" },
    ],
    plansH2: "Plans",
    plansLead: "Low daily cost, more work done. Full pricing and credit details are on the Plans page.",
    perMonth: "/ month",
    free: { t: "Free", p: "₹0", d: "To get started", cta: "Start free" },
    plans: [
      { t: "Basic", p: "₹299", d: "Everyday small tasks", cta: "Choose Basic", pts: ["Under ₹10 a day", "Each image costs about ₹10 or less"] },
      { t: "Pro", p: "₹499", d: "Most popular, daily work", cta: "Choose Pro", pop: true, pts: ["Under ₹17 a day", "Each image costs about ₹5 or less"] },
      { t: "Super", p: "₹1,499", d: "More work, more credits", cta: "Choose Super", pts: ["Under ₹50 a day", "Each image costs about ₹4 or less"] },
    ],
    enterprise: { t: "Team & Enterprise", d: "For teams or large businesses. Talk to us directly.", cta: "Contact sales" },
    faqH2: "Frequently asked questions",
    faq: [
      { q: "What is Sthamly?", a: "Sthamly is an AI agent platform for everyday work. You can create your own agent and use it in Hindi, Hinglish or English." },
      { q: "What is an AI agent?", a: "An AI agent is an AI assistant built for a specific task. On Sthamly you can create your own agent for your work." },
      { q: "Can beginners use Sthamly?", a: "Yes. Write what you need in simple words, the way you would tell a shopkeeper. You don't need coding skills." },
      { q: "Does it work in Hindi?", a: "Yes, in Hindi, Hinglish and English. Switching the language changes the whole page too." },
      { q: "Can I use it without logging in?", a: "Some features work without logging in. Once you create an account, your chats and credits stay with you." },
      { q: "How do payments work?", a: "Payments on the Plans page are made by UPI or card. Credit details are shown there." },
    ],
    faqMore: "More questions",
    footer: { privacy: "Privacy", terms: "Terms", refund: "Refund", contact: "Contact", blog: "Blog", community: "WhatsApp community" },
    switchTo: "हिंदी में पढ़ें",
    switchPath: "/",
    faqPath: "/en/faq",
  },
} as const;

export function HomeLanding({ lang = "hi" }: { lang?: Lang }) {
  const t = T[lang];
  const [planTab, setPlanTab] = useState<"individual" | "team">("individual");

  return (
    <div className="home" lang={lang}>
      <main className="home-page">
        <section className="home-hero">
          <h1 className="home-hero-title">
            {t.h1.split(". ").map((line) => (
              <span key={line} className="home-hero-line">
                {line.endsWith(".") ? line : line + "."}
              </span>
            ))}
          </h1>
          <p className="home-hero-lead">{t.lead}</p>
          <div className="home-login-card" aria-label={t.cardTitle}>
            <Link to="/login" className="home-login-btn home-login-google">
              {t.google}
            </Link>
            <p className="home-login-or">{t.or}</p>
            <Link to="/login" className="home-login-btn home-login-email">
              {t.email}
            </Link>
          </div>
        <div className="home-trust">
          <a href="/recognition/ideanest-6-certificate.jpg" target="_blank" rel="noopener" className="home-trust-badge">
            <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
              <circle cx="12" cy="9" r="6" fill="none" stroke="currentColor" strokeWidth="2" />
              <path d="M8.5 14 7 22l5-2.5L17 22l-1.5-8" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
            </svg>
            <span>
              {lang === "en"
                ? "Pre-Incubated at AIC-NITF · IdeaNest 6.0 · View certificate"
                : "AIC-NITF में प्री-इनक्यूबेटेड · IdeaNest 6.0 · प्रमाणपत्र देखें"}
            </span>
          </a>
        </div>
        </section>


        <section className="home-section" aria-labelledby="home-plans-h">
          <h2 id="home-plans-h" className="home-section-title">{t.plansH2}</h2>
          <p className="home-section-lead">{t.plansLead}</p>
          <div className="home-plan-tabs" role="tablist" aria-label={lang === "en" ? "Plan type" : "प्लान का प्रकार"}>
            <button
              type="button"
              role="tab"
              aria-selected={planTab === "individual"}
              className={planTab === "individual" ? "home-plan-tab home-plan-tab-on" : "home-plan-tab"}
              onClick={() => setPlanTab("individual")}
            >
              {lang === "en" ? "Individual" : "व्यक्तिगत"}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={planTab === "team"}
              className={planTab === "team" ? "home-plan-tab home-plan-tab-on" : "home-plan-tab"}
              onClick={() => setPlanTab("team")}
            >
              {lang === "en" ? "Team and Enterprise" : "टीम और एंटरप्राइज़"}
            </button>
          </div>
          {planTab === "team" ? (
            <Suspense fallback={null}>
              <TeamEnterprisePlans lang={lang} />
            </Suspense>
          ) : (
          <div className="home-plan-grid">
            <div className="home-plan-card">
              <h3>{t.free.t}</h3>
              <p className="home-plan-price">{t.free.p}</p>
              <p className="home-plan-desc">{t.free.d}</p>
              <Link to="/login" className="home-plan-btn">{t.free.cta}</Link>
            </div>
            {t.plans.map((p) => (
              <div key={p.t} className={"home-plan-card" + ("pop" in p && p.pop ? " home-plan-pop" : "")}>
                <h3>{p.t}</h3>
                <p className="home-plan-price">
                  {p.p} <span>{t.perMonth}</span>
                </p>
                <p className="home-plan-desc">{p.d}</p>
                <ul className="home-plan-pts">
                  {p.pts.map((x) => (
                    <li key={x}>{x}</li>
                  ))}
                </ul>
                <Link to="/plans" className="home-plan-btn">{p.cta}</Link>
              </div>
            ))}
          </div>
          )}
        </section>

        <section className="home-section" aria-labelledby="home-faq-h">
          <h2 id="home-faq-h" className="home-section-title">{t.faqH2}</h2>
          <div className="home-faq">
            {t.faq.map((f) => (
              <details key={f.q} className="home-faq-item">
                <summary>{f.q}</summary>
                <p>{f.a}</p>
              </details>
            ))}
          </div>
          <p className="home-faq-more">
            <Link to={t.faqPath}>{t.faqMore}</Link>
          </p>
        </section>
      </main>

      <PublicAppReviews lang={lang} />

      <footer className="home-foot">
        <div className="home-foot-top">
          <div className="home-foot-brand">
            <span className="home-foot-logo">Sthamly</span>
            <p className="home-foot-copy">© 2026 Sthamly</p>
          </div>
          <div className="home-foot-grid">
            <div>
              <p className="home-footer-h">{lang === "en" ? "Product" : "प्रोडक्ट"}</p>
              <Link to="/chat">{lang === "en" ? "Agents" : "एजेंट"}</Link>
              <Link to="/en/create-ai-agent">Create AI Agent</Link>
              <Link to="/en/explore-ai-agents">Explore AI Agents</Link>
              <Link to="/en/how-it-works">How Sthamly Works</Link>
              <Link to="/plans">{t.navPlans}</Link>
              <Link to={t.faqPath}>{t.navFaq}</Link>
            </div>
            <div>
              <p className="home-footer-h">{lang === "en" ? "Agents" : "एजेंट"}</p>
              {t.agents.map((ag) => (
                <Link key={ag.t} to="/chat">{ag.t}</Link>
              ))}
            </div>
            <div>
              <p className="home-footer-h">{lang === "en" ? "Resources" : "संसाधन"}</p>
              <Link to="/blog">{t.footer.blog}</Link>
              <a href={COMMUNITY_URL} target="_blank" rel="noopener">{t.footer.community}</a>
            </div>
            <div>
              <p className="home-footer-h">{lang === "en" ? "Company" : "कंपनी"}</p>
              <Link to="/en/about">About Sthamly</Link>
              <Link to="/en/ai-agents-for-business">AI Agents for Business</Link>
              <Link to="/en/pricing">Pricing & Plans</Link>
              <Link to="/contact">{t.footer.contact}</Link>
              <Link to="/contact">{lang === "en" ? "Sales" : "सेल्स"}</Link>
            </div>
            <div>
              <p className="home-footer-h">{lang === "en" ? "Terms and policies" : "शर्तें और नीतियाँ"}</p>
              <Link to="/privacy">{t.footer.privacy}</Link>
              <Link to="/terms">{t.footer.terms}</Link>
              <Link to="/refund">{t.footer.refund}</Link>
            </div>
          </div>
        </div>
        <div className="home-foot-bottom">
          <Link to={t.switchPath} className="home-switch-lang">{t.switchTo}</Link>
        </div>
      </footer>
    </div>
  );
}
