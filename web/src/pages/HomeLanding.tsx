// Sthamly: "/" ka homepage. Sirf wo log dekhte hain jo login nahi hain (signed-in user seedha /chat par jaata hai).
// Chat guest ke liye bhi khula hai, isliye yahan ek bada "चैट शुरू करें" button hai.

import { Link } from "react-router-dom";
import { PolicyLinks } from "../components/PolicyLinks";
import { TOOL_PAGES } from "../lib/toolPages";
import "./PolicyPage.css";
import "./HomeLanding.css";

export function HomeLanding() {
  return (
    <main className="policy-page home-landing">
      <section className="home-hero">
        <p className="home-eyebrow">छोटे दुकानदारों और सेलर के लिए</p>
        <h1>Sthamly: हिंदी और हिंग्लिश में आपका सहायक</h1>
        <p className="home-lead">
          फ़ोटो भेजिए या सवाल पूछिए। Sthamly आपका काम और रोल अपने-आप समझ लेता है, इसलिए लंबा प्रॉम्प्ट लिखने की ज़रूरत नहीं।
        </p>
        <div className="home-cta-row">
          <Link to="/chat" className="home-cta home-cta-primary">
            चैट शुरू करें
          </Link>
          <Link to="/create" className="home-cta">
            फ़ोटो और लिस्टिंग बनाएँ
          </Link>
        </div>
      </section>

      <section>
        <h2>यह कैसे काम करता है</h2>
        <ol className="home-steps">
          <li>सवाल लिखें या फ़ोटो भेजें।</li>
          <li>Sthamly काम और रोल चुनकर जवाब देता है।</li>
          <li>जवाब पढ़ें, कॉपी करें, और ज़रूरत हो तो बदलवाएँ।</li>
        </ol>
      </section>

      <section>
        <h2>क्या-क्या कर सकता है</h2>
        <ul className="home-tool-grid">
          {TOOL_PAGES.map((tool) => (
            <li key={tool.slug}>
              <Link to={tool.path}>{tool.h1}</Link>
              <p>{tool.description}</p>
            </li>
          ))}
        </ul>
      </section>

      <section>
        <h2>प्लान और सवाल-जवाब</h2>
        <p>
          भुगतान और क्रेडिट की जानकारी <Link to="/plans">प्लान</Link> पर है। आम सवालों के जवाब{" "}
          <Link to="/faq">अक्सर पूछे सवाल</Link> पर हैं।
        </p>
      </section>

      <PolicyLinks />
    </main>
  );
}
