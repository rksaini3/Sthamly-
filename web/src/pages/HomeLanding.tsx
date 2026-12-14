// Sthamly: "/" (Hindi) aur "/en" (English) ka homepage. Sirf wo log dekhte hain jo login nahi hain (signed-in user seedha /chat par jaata hai).
// Design: Claude jaisa chat-first (bada composer), aur Anthropic jaisa saaf editorial layout. Font system ke hi hain (CSP mein Google Fonts band hai).

import { PublicAppReviews } from "../components/PublicAppReviews";
import { Link } from "react-router-dom";
import type { Lang } from "../lib/seo";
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
    composerPlaceholder: "जैसे: मेरे प्रोडक्ट के लिए कुर्ती का टाइटल लिखो…",
    chips: [
      { label: "प्रोडक्ट फ़ोटो का बैकग्राउंड", path: "/product-photo-white-background" },
      { label: "प्रोडक्ट टाइटल", path: "/product-title-generator" },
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
    h1: "Sthamly — AI for everyone. No prompts needed.",
    tagline: "Sthamly: Your Trusted Business Partner.",
    lead: "Sthamly is an everyday AI agent built to simplify work, study and creation. Hand off tasks in Hindi, Hinglish or English, without writing complex prompts.",
    composerLabel: "Type a question in the chat",
    composerPlaceholder: "For example: write a product title for a cotton kurti…",
    chips: [
      { label: "Clean a product photo", path: "/en/tools/product-photo-white-background" },
      { label: "Product title", path: "/en/tools/product-title-generator" },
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

  return (
    <div className="home" lang={lang}>
      <main className="home-min">
        <h1 className="home-min-tag">{t.h1}</h1>
        <div className="home-min-actions">
          <Link to="/login" className="home-btn home-btn-dark">
            {t.login}
          </Link>
          <Link to="/plans" className="home-btn home-btn-outline">
            {t.navPlans}
          </Link>
        </div>
      </main>

      <section className="home-recog" aria-labelledby="home-recog-title">
        <h2 id="home-recog-title" className="home-recog-title">
          {lang === "en" ? "Recognition" : "पहचान"}
        </h2>
        <a href="/recognition/ideanest-6-certificate.jpg" target="_blank" rel="noopener" className="home-recog-card">
          <img
            src="/recognition/ideanest-6-certificate.jpg"
            alt={
              lang === "en"
                ? "Certificate: Sthamly Technologies completed the IdeaNest 6.0 Pre-Incubation Program, AIC-NITF, June to August 2026"
                : "प्रमाणपत्र: Sthamly Technologies ने IdeaNest 6.0 प्री-इनक्यूबेशन प्रोग्राम पूरा किया, AIC-NITF, जून से अगस्त 2026"
            }
            decoding="sync"
            width={805}
            height={587}
          />
        </a>
        <p className="home-recog-caption">
          {lang === "en"
            ? "IdeaNest 6.0 Pre-Incubation Program, AIC-Nalanda Institute of Technology Foundation (June to August 2026)"
            : "IdeaNest 6.0 प्री-इनक्यूबेशन प्रोग्राम, AIC-Nalanda Institute of Technology Foundation (जून से अगस्त 2026)"}
        </p>
      </section>

      <PublicAppReviews lang={lang} />

      <footer className="home-min-footer">
        <Link to="/privacy">{lang === "en" ? "Privacy" : "गोपनीयता"}</Link>
        <Link to="/terms">{lang === "en" ? "Terms" : "शर्तें"}</Link>
        <Link to="/refund">{lang === "en" ? "Refund" : "रिफ़ंड"}</Link>
        <Link to="/contact">{lang === "en" ? "Contact" : "संपर्क"}</Link>
      </footer>
    </div>
  );
}
