// Team aur Enterprise plans: sirf jaankari aur sales ke liye contact. Team seat ki kharidari abhi app mein nahi hai,
// isliye dono buttons /contact par le jaate hain (plan ke naam ke saath).
import { useState } from "react";
import { Link } from "react-router-dom";
import { useLang } from "../lib/langContext";
import "./PlansPage.css";

type Cycle = "annual" | "monthly";

const TEAM_FEATURES_HI = [
  "सिर्फ़ हिंदी, Hinglish और English में आउटपुट",
  "टीम के लिए तैयार वर्कफ़्लो टेम्पलेट: शिक्षा, एजेंसी, सेल्स और ऑपरेशन",
  "साझा टीम वर्कस्पेस, ब्रांड वॉइस और अंदरूनी दस्तावेज़ों की लाइब्रेरी",
  "हर महीने तय सीट कोटा, ज़रूरत पड़ने पर ₹199 के टॉप-अप पैक",
  "Standard और Pro सीट एक ही वर्कस्पेस में",
  "एडमिन कंसोल, कभी भी सीट बदलें",
  "GST वाला बिल: UPI Autopay, कार्ड और नेट बैंकिंग",
  "आपके वर्कस्पेस का डेटा डिफ़ॉल्ट रूप से मॉडल की ट्रेनिंग में नहीं जाता",
];

const TEAM_FEATURES_EN = [
  "Output in Hindi, Hinglish and English",
  "Ready-to-use workflow templates for education, agencies, sales and operations",
  "Shared team workspace, brand voice and internal document library",
  "Fixed monthly seat quota, with ₹199 top-up packs when needed",
  "Standard and Pro seats in one workspace",
  "Central admin console with instant seat reassignment",
  "GST-compliant invoicing with UPI Autopay, cards and net banking",
  "Your workspace data is not used for model training by default",
];

const ENTERPRISE_FEATURES_HI = [
  "सभी Team सुविधाएँ, और:",
  "पूरी संस्था का पूल्ड उपयोग, हर विभाग की खर्च सीमा के साथ",
  "भूमिका आधारित पहुँच: Owner, Admin, Manager, Member",
  "कई शाखाएँ और ग्राहकों के लिए अलग-अलग वर्कस्पेस",
  "कस्टम लोगो और हेडर वाले एक्सपोर्ट",
  "ऑडिट लॉग और डेटा रखने की नीति पर नियंत्रण",
  "API और webhook, अंदरूनी ऐप और पोर्टल के लिए",
  "समर्पित ऑनबोर्डिंग, टीम ट्रेनिंग और प्राथमिकता SLA सपोर्ट",
];

const ENTERPRISE_FEATURES_EN = [
  "Everything in Team, plus:",
  "Organisation-wide pooled usage with per-department spend limits",
  "Role-based access: Owner, Admin, Manager, Member",
  "Multi-branch and multi-client isolated workspaces",
  "White-label exports with custom logo and header",
  "Audit logs and configurable data retention",
  "API and webhook integrations for internal apps and portals",
  "Dedicated onboarding, team training and priority SLA support",
];

export function TeamEnterprisePlans({ lang: langProp }: { lang?: "hi" | "en" } = {}) {
  const { lang: ctxLang } = useLang();
  const lang = langProp ?? ctxLang;
  const en = lang === "en";
  const [cycle, setCycle] = useState<Cycle>("annual");
  const annual = cycle === "annual";

  return (
    <section className="pp-team" aria-labelledby="pp-team-title">
      <h2 id="pp-team-title" className="pp-h2">{en ? "Team and Enterprise" : "टीम और एंटरप्राइज़"}</h2>
      <p className="pp-note">
        {en ? "For teams and organisations. Prices exclude 18% GST." : "टीम और संस्थाओं के लिए। कीमतें 18% GST के बिना हैं।"}
      </p>

      <div className="pp-cycle" role="group" aria-label={en ? "Billing cycle" : "बिलिंग अवधि"}>
        <button type="button" className={annual ? "pp-btn pp-btn-small pp-btn-primary" : "pp-btn pp-btn-small"} aria-pressed={annual} onClick={() => setCycle("annual")}>
          {en ? "Annual (save 17%)" : "सालाना (17% बचत)"}
        </button>
        <button type="button" className={!annual ? "pp-btn pp-btn-small pp-btn-primary" : "pp-btn pp-btn-small"} aria-pressed={!annual} onClick={() => setCycle("monthly")}>
          {en ? "Monthly" : "मासिक"}
        </button>
      </div>

      <div className="pp-team-grid">
        <article className="pp-team-card">
          <h3>Team</h3>
          <p className="pp-team-tag">{en ? "Predictable usage for growing teams · 2–150 seats" : "बढ़ती टीमों के लिए तय उपयोग · 2–150 सीट"}</p>
          <p className="pp-team-price">
            <strong>{annual ? "₹299" : "₹349"}</strong> {en ? "/ seat / month" : "/ सीट / महीना"}
          </p>
          <p className="pp-note">
            {en
              ? `${annual ? "Billed annually" : "Billed monthly"}, +18% GST. Minimum 5 seats (₹1,495/mo billed annually).`
              : `${annual ? "सालाना बिलिंग" : "मासिक बिलिंग"}, +18% GST। न्यूनतम 5 सीट (सालाना पर ₹1,495/महीना)।`}
          </p>
          <p className="pp-team-price">
            <strong>{annual ? "₹699" : "₹799"}</strong> {en ? "/ Pro seat / month" : "/ Pro सीट / महीना"}
          </p>
          <p className="pp-note">
            {en ? "3× monthly allowance with priority deep-reasoning models." : "महीने की सीमा 3 गुना, और गहरी सोच वाले मॉडल की प्राथमिकता।"}
          </p>
          <ul className="pp-team-list">
            {(en ? TEAM_FEATURES_EN : TEAM_FEATURES_HI).map((f) => (
              <li key={f}>{f}</li>
            ))}
          </ul>
          <Link to="/contact?plan=team" className="pp-btn pp-btn-primary">
            {en ? "Get Team plan" : "Team प्लान लें"}
          </Link>
        </article>

        <article className="pp-team-card">
          <h3>Enterprise</h3>
          <p className="pp-team-tag">{en ? "Flexible pooled usage and governance · 25+ seats" : "लचीला पूल्ड उपयोग और नियंत्रण · 25+ सीट"}</p>
          <p className="pp-team-price">
            <strong>{en ? "Custom" : "कस्टम"}</strong>
          </p>
          <p className="pp-note">
            {en ? "Custom seat fee plus pooled usage credits, billed annually." : "कस्टम सीट शुल्क और पूल्ड उपयोग क्रेडिट, सालाना बिलिंग।"}
          </p>
          <ul className="pp-team-list">
            {(en ? ENTERPRISE_FEATURES_EN : ENTERPRISE_FEATURES_HI).map((f) => (
              <li key={f}>{f}</li>
            ))}
          </ul>
          <Link to="/contact?plan=enterprise" className="pp-btn">
            {en ? "Contact sales" : "सेल्स से बात करें"}
          </Link>
        </article>
      </div>
    </section>
  );
}
