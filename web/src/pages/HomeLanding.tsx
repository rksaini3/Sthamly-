// Sthamly: "/" (Hindi) aur "/en" (English) ka homepage. Sirf wo log dekhte hain jo login nahi hain (signed-in user seedha /chat par jaata hai).
// Design: Claude jaisa chat-first (bada composer), aur Anthropic jaisa saaf editorial layout. Font system ke hi hain (CSP mein Google Fonts band hai).

import { Link } from "react-router-dom";
import type { Lang } from "../lib/seo";
import { TOOL_PAGES } from "../lib/toolPages";
import { TOOL_PAGES_EN } from "../lib/toolPagesEn";
import "./HomeLanding.css";

const T = {
  hi: {
    navTools: "टूल",
    navFaq: "सवाल-जवाब",
    navPlans: "प्लान",
    login: "लॉग-इन",
    cta: "चैट शुरू करें",
    pill: "हिंदी · हिंग्लिश · English",
    h1: "सबके लिए AI एजेंट — बिना लंबा प्रॉम्प्ट लिखे काम करें",
    tagline: "",
    lead: "फ़ोटो भेजिए या सवाल पूछिए। Sthamly आपका काम और रोल अपने-आप समझ लेता है, इसलिए लंबा प्रॉम्प्ट लिखने की ज़रूरत नहीं।",
    composerLabel: "चैट में सवाल लिखें",
    composerPlaceholder: "जैसे: Meesho के लिए कुर्ती का टाइटल लिखो…",
    chips: [
      { label: "प्रोडक्ट फ़ोटो का बैकग्राउंड", path: "/product-photo-white-background" },
      { label: "Meesho टाइटल", path: "/meesho-title-generator" },
      { label: "पेमेंट रिमाइंडर", path: "/whatsapp-payment-reminder" },
    ],
    howH2: "यह कैसे काम करता है",
    steps: [
      { t: "सवाल लिखें या फ़ोटो भेजें", d: "हिंदी, हिंग्लिश या English, जैसे बोलते हैं वैसे।" },
      { t: "Sthamly काम और रोल चुनता है", d: "आपको टूल ढूँढने या लंबा प्रॉम्प्ट लिखने की ज़रूरत नहीं।" },
      { t: "जवाब पढ़ें, कॉपी करें", d: "ज़रूरत हो तो बदलवाएँ। सही-गलत की ज़िम्मेदारी आपकी जाँच पर है।" },
    ],
    toolsH2: "क्या-क्या कर सकता है",
    toolsLead: "छोटे काम, जो रोज़ के दुकान में आते हैं।",
    bandH2: "आज ही शुरू करें",
    bandP: "कुछ सुविधाएँ बिना लॉग-इन के भी चलती हैं। खाता बाद में बना सकते हैं।",
    bandPrimary: "चैट शुरू करें",
    bandSecondary: "प्लान देखें",
    faqLine: "भुगतान और क्रेडिट की जानकारी प्लान पर है। आम सवालों के जवाब अक्सर पूछे सवाल पर हैं।",
    faqLink: "अक्सर पूछे सवाल",
    switchTo: "Read this page in English",
    switchPath: "/en",
    faqPath: "/faq",
    homePath: "/",
    copy: "© 2026 Sthamly",
  },
  en: {
    navTools: "Tools",
    navFaq: "FAQ",
    navPlans: "Plans",
    login: "Log in",
    cta: "Start chatting",
    pill: "English · Hindi · Hinglish",
    h1: "AI Agent for Everyone — No Prompts Needed",
    tagline: "Sthamly: Your Trusted Business Partner.",
    lead: "Sthamly is an everyday AI agent built to simplify work, study and creation. Hand off tasks in Hindi, Hinglish or English, without writing complex prompts.",
    composerLabel: "Type a question in the chat",
    composerPlaceholder: "For example: write a Meesho title for a cotton kurti…",
    chips: [
      { label: "Clean a product photo", path: "/en/tools/product-photo-white-background" },
      { label: "Meesho title", path: "/en/tools/meesho-title-generator" },
      { label: "Payment reminder", path: "/en/tools/whatsapp-payment-reminder" },
    ],
    howH2: "How it works",
    steps: [
      { t: "Type a question or send a photo", d: "In English, Hindi or Hinglish, the way you speak." },
      { t: "Sthamly picks the task and role", d: "No need to find a tool or write a long prompt." },
      { t: "Read, copy, and adjust", d: "Ask for changes if needed. Check the answer before you use it." },
    ],
    toolsH2: "What it can do",
    toolsLead: "Small jobs that come up in a shop every day.",
    bandH2: "Start today",
    bandP: "Some features work without logging in. You can create an account later.",
    bandPrimary: "Start chatting",
    bandSecondary: "See plans",
    faqLine: "Pricing and credits are on the Plans page. Answers to common questions are in the FAQ.",
    faqLink: "FAQ",
    switchTo: "हिंदी में पढ़ें",
    switchPath: "/",
    faqPath: "/en/faq",
    homePath: "/en",
    copy: "© 2026 Sthamly",
  },
} as const;

export function HomeLanding({ lang = "hi" }: { lang?: Lang }) {
  const t = T[lang];
  const tools = lang === "en" ? TOOL_PAGES_EN : TOOL_PAGES;

  return (
    <div className="home" lang={lang}>
      <header className="home-nav">
        <Link to={t.homePath} className="home-brand" aria-label="Sthamly">
          <span className="home-mark" aria-hidden>S</span>
          Sthamly
        </Link>
        <nav className="home-nav-links" aria-label={lang === "en" ? "Main" : "मुख्य मेनू"}>
          <Link to="/en/work">{lang === "en" ? "Work" : "काम"}</Link>
          <Link to="/en/studio">Studio</Link>
          <Link to="/api-docs">Platform</Link>
          <a href="#tools">{t.navTools}</a>
          <Link to={t.faqPath}>{t.navFaq}</Link>
          <Link to="/plans">{t.navPlans}</Link>
        </nav>
        <div className="home-nav-actions">
          <Link to="/login" className="home-link">
            {t.login}
          </Link>
          <Link to="/chat" className="home-btn home-btn-dark">
            {t.cta}
          </Link>
        </div>
      </header>

      <main>
        <section className="home-hero">
          <h1>{t.h1}</h1>
          <p className="home-lead">{t.lead}</p>

          <Link to="/chat" className="home-composer" aria-label={t.composerLabel}>
            <span className="home-composer-text">{t.composerPlaceholder}</span>
            <span className="home-composer-send" aria-hidden>
              ↑
            </span>
          </Link>

          <ul className="home-chips">
            {t.chips.map((c) => (
              <li key={c.path}>
                <Link to={c.path}>{c.label}</Link>
              </li>
            ))}
          </ul>
        </section>

        <section id="tools" className="home-section">
          <h2>{t.toolsH2}</h2>
          <p className="home-section-lead">{t.toolsLead}</p>
          <ul className="home-tool-grid">
            {tools.map((tool) => (
              <li key={tool.slug}>
                <Link to={tool.path} className="home-tool-card">
                  <span className="home-tool-title">{tool.h1}</span>
                  <span className="home-tool-desc">{tool.description}</span>
                  <span className="home-tool-arrow" aria-hidden>
                    →
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <section className="home-section home-faq-line">
          <p>
            {t.faqLine} <Link to={t.faqPath}>{t.faqLink}</Link>
          </p>
          <p>
            <Link to={t.switchPath}>{t.switchTo}</Link>
          </p>
        </section>
      </main>

      <footer className="home-footer">
        <div className="home-footer-cols">
          <div>
            <h4>{lang === "en" ? "Products" : "सेवाएँ"}</h4>
            <Link to="/en/work">{lang === "en" ? "Work" : "काम"}</Link>
            <Link to="/en/studio">Studio</Link>
            <Link to="/api-docs">{lang === "en" ? "Platform" : "Platform"}</Link>
            <Link to="/plans">{t.navPlans}</Link>
            <Link to="/chat">Login</Link>
          </div>
          <div>
            <h4>{lang === "en" ? "Help" : "मदद"}</h4>
            <Link to={t.faqPath}>{t.navFaq}</Link>
            <Link to="/contact">{lang === "en" ? "Contact" : "संपर्क"}</Link>
          </div>
          <div>
            <h4>{lang === "en" ? "Legal" : "कानूनी"}</h4>
            <Link to="/privacy">{lang === "en" ? "Privacy" : "गोपनीयता"}</Link>
            <Link to="/terms">{lang === "en" ? "Terms" : "शर्तें"}</Link>
            <Link to="/refund">{lang === "en" ? "Refund" : "रिफ़ंड"}</Link>
            <Link to="/delete-account">{lang === "en" ? "Delete account" : "खाता हटाएँ"}</Link>
          </div>
        </div>
        <p className="home-copy">{t.copy}</p>
      </footer>
    </div>
  );
}
