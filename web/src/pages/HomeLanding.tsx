// Sthamly: "/" (Hindi) aur "/en" (English) ka homepage. Sirf wo log dekhte hain jo login nahi hain (signed-in user seedha /chat par jaata hai).
// Chat guest ke liye bhi khula hai, isliye yahan ek bada "चैट शुरू करें" / "Start chatting" button hai.

import { Link } from "react-router-dom";
import { PolicyLinks } from "../components/PolicyLinks";
import type { Lang } from "../lib/seo";
import { TOOL_PAGES } from "../lib/toolPages";
import { TOOL_PAGES_EN } from "../lib/toolPagesEn";
import "./PolicyPage.css";
import "./HomeLanding.css";

const T = {
  hi: {
    eyebrow: "छोटे दुकानदारों और सेलर के लिए",
    h1: "Sthamly: हिंदी और हिंग्लिश में आपका सहायक",
    lead: "फ़ोटो भेजिए या सवाल पूछिए। Sthamly आपका काम और रोल अपने-आप समझ लेता है, इसलिए लंबा प्रॉम्प्ट लिखने की ज़रूरत नहीं।",
    cta1: "चैट शुरू करें",
    cta2: "फ़ोटो और लिस्टिंग बनाएँ",
    howH2: "यह कैसे काम करता है",
    steps: [
      "सवाल लिखें या फ़ोटो भेजें।",
      "Sthamly काम और रोल चुनकर जवाब देता है।",
      "जवाब पढ़ें, कॉपी करें, और ज़रूरत हो तो बदलवाएँ।",
    ],
    toolsH2: "क्या-क्या कर सकता है",
    planH2: "प्लान और सवाल-जवाब",
    planBefore: "भुगतान और क्रेडिट की जानकारी ",
    planLink: "प्लान",
    planMid: " पर है। आम सवालों के जवाब ",
    faqLink: "अक्सर पूछे सवाल",
    planEnd: " पर हैं।",
    faqPath: "/faq",
    switchTo: "Read this page in English",
    switchPath: "/en",
  },
  en: {
    eyebrow: "For small shopkeepers, sellers and creators",
    h1: "Sthamly: an AI helper for small shopkeepers, in English, Hindi and Hinglish",
    lead: "Send a photo or ask a question. Sthamly works out your task and role on its own, so you don't need a long prompt.",
    cta1: "Start chatting",
    cta2: "Make photos and listings",
    howH2: "How it works",
    steps: [
      "Type a question or send a photo.",
      "Sthamly picks the right task and role, and answers.",
      "Read the reply, copy it, and ask for changes if you need them.",
    ],
    toolsH2: "What it can do",
    planH2: "Plans and questions",
    planBefore: "Pricing and credits are on the ",
    planLink: "Plans",
    planMid: " page. Answers to common questions are on the ",
    faqLink: "FAQ",
    planEnd: " page.",
    faqPath: "/en/faq",
    switchTo: "हिंदी में पढ़ें",
    switchPath: "/",
  },
} as const;

export function HomeLanding({ lang = "hi" }: { lang?: Lang }) {
  const t = T[lang];
  const tools = lang === "en" ? TOOL_PAGES_EN : TOOL_PAGES;

  return (
    <main className="policy-page home-landing" lang={lang}>
      <section className="home-hero">
        <p className="home-eyebrow">{t.eyebrow}</p>
        <h1>{t.h1}</h1>
        <p className="home-lead">{t.lead}</p>
        <div className="home-cta-row">
          <Link to="/chat" className="home-cta home-cta-primary">
            {t.cta1}
          </Link>
          <Link to="/create" className="home-cta">
            {t.cta2}
          </Link>
        </div>
      </section>

      <section>
        <h2>{t.howH2}</h2>
        <ol className="home-steps">
          {t.steps.map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ol>
      </section>

      <section>
        <h2>{t.toolsH2}</h2>
        <ul className="home-tool-grid">
          {tools.map((tool) => (
            <li key={tool.slug}>
              <Link to={tool.path}>{tool.h1}</Link>
              <p>{tool.description}</p>
            </li>
          ))}
        </ul>
      </section>

      <section>
        <h2>{t.planH2}</h2>
        <p>
          {t.planBefore}
          <Link to="/plans">{t.planLink}</Link>
          {t.planMid}
          <Link to={t.faqPath}>{t.faqLink}</Link>
          {t.planEnd}
        </p>
        <p>
          <Link to={t.switchPath}>{t.switchTo}</Link>
        </p>
      </section>

      <PolicyLinks lang={lang} />
    </main>
  );
}
