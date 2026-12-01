// Sthamly: ek tool ka search-friendly page (jaise "Meesho listing hindi"). Content lib/toolPages.ts mein hai.
// FAQ ke saath FAQPage schema aur baaki tools ke links hain, taaki Google aur AI in pages ko samajh sakein.

import { Link, useParams } from "react-router-dom";
import { PolicyLinks } from "../components/PolicyLinks";
import { TOOL_PAGES, findToolPage } from "../lib/toolPages";
import "./PolicyPage.css";
import "./ToolPage.css";

// slug prop naye top-level routes ke liye hai. /tools/:slug route params se aata hai.
export function ToolPage({ slug: slugProp }: { slug?: string }) {
  const params = useParams();
  const tool = findToolPage(slugProp ?? params.slug);

  if (!tool) {
    return (
      <div className="policy-page">
        <header className="policy-head">
          <h1>यह टूल नहीं मिला</h1>
        </header>
        <p>
          <Link to="/chat">Sthamly चैट पर जाएँ</Link>
        </p>
      </div>
    );
  }

  const others = TOOL_PAGES.filter((t) => t.slug !== tool.slug);

  return (
    <div className="policy-page tool-page">
      <header className="policy-head">
        <Link to="/chat" className="policy-back">
          ← चैट पर वापस
        </Link>
        <h1>{tool.h1}</h1>
      </header>

      <section>
        <p>{tool.intro}</p>
      </section>

      {tool.article?.map((sec) => (
        <section key={sec.h}>
          <h2>{sec.h}</h2>
          {sec.p.map((para) => (
            <p key={para.slice(0, 40)}>{para}</p>
          ))}
        </section>
      ))}

      <section>
        <h2>कैसे करें</h2>
        <ol className="tool-steps">
          {tool.steps.map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ol>
      </section>

      <section>
        <h2>उदाहरण</h2>
        <div className="tool-example">
          <p>
            <strong>आप लिखें:</strong> {tool.example.input}
          </p>
          <p>
            <strong>नमूना जवाब:</strong> {tool.example.output}
          </p>
          <p className="tool-note">यह सिर्फ़ उदाहरण है। असली जवाब आपकी जानकारी पर निर्भर करता है।</p>
        </div>
      </section>

      <section>
        <Link to="/chat" className="tool-cta">
          Sthamly पर मुफ़्त में आज़माएँ
        </Link>
      </section>

      <section>
        <h2>अक्सर पूछे जाने वाले सवाल</h2>
        {/* FAQPage schema: server par bhi bane, isliye inline script. */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "FAQPage",
              mainEntity: tool.faqs.map((f) => ({
                "@type": "Question",
                name: f.q,
                acceptedAnswer: { "@type": "Answer", text: f.a },
              })),
            }),
          }}
        />
        <article className="faq-list">
          {tool.faqs.map((f) => (
            <details key={f.q} className="faq-item">
              <summary>{f.q}</summary>
              <p>{f.a}</p>
            </details>
          ))}
        </article>
      </section>

      <section>
        <h2>और टूल</h2>
        <ul className="tool-links">
          {others.map((t) => (
            <li key={t.slug}>
              <Link to={t.path}>{t.h1}</Link>
            </li>
          ))}
        </ul>
      </section>

      <PolicyLinks />
    </div>
  );
}
