// Sthamly: ek tool ka search-friendly page (jaise "Meesho listing hindi"). Content lib/toolPages.ts (Hindi) aur toolPagesEn.ts (English) mein hai.
// FAQ ke saath FAQPage schema aur baaki tools ke links hain, taaki Google aur AI in pages ko samajh sakein.

import { Link, useParams } from "react-router-dom";
import { PolicyLinks } from "../components/PolicyLinks";
import type { Lang } from "../lib/seo";
import { TOOL_PAGES, findToolPage } from "../lib/toolPages";
import { TOOL_PAGES_EN, findToolPageEn } from "../lib/toolPagesEn";
import "./PolicyPage.css";
import "./ToolPage.css";

const LABELS = {
  hi: {
    back: "← चैट पर वापस",
    steps: "कैसे करें",
    example: "उदाहरण",
    you: "आप लिखें:",
    sample: "नमूना जवाब:",
    note: "यह सिर्फ़ उदाहरण है। असली जवाब आपकी जानकारी पर निर्भर करता है।",
    cta: "Sthamly पर मुफ़्त में आज़माएँ",
    faq: "अक्सर पूछे जाने वाले सवाल",
    more: "और टूल",
    notFound: "यह टूल नहीं मिला",
    toChat: "Sthamly चैट पर जाएँ",
  },
  en: {
    back: "← Back to chat",
    steps: "How to use",
    example: "Example",
    you: "You type:",
    sample: "Sample reply:",
    note: "This is only an example. Your real reply depends on your details.",
    cta: "Try Sthamly free",
    faq: "Frequently asked questions",
    more: "More tools",
    notFound: "Tool not found",
    toChat: "Go to Sthamly chat",
  },
} as const;

// slug prop naye top-level routes ke liye hai. /tools/:slug aur /en/tools/:slug route params se aata hai.
export function ToolPage({ slug: slugProp, lang = "hi" }: { slug?: string; lang?: Lang }) {
  const params = useParams();
  const L = LABELS[lang];
  const slug = slugProp ?? params.slug;
  const tool = lang === "en" ? findToolPageEn(slug) : findToolPage(slug);

  if (!tool) {
    return (
      <div className="policy-page">
        <header className="policy-head">
          <h1>{L.notFound}</h1>
        </header>
        <p>
          <Link to="/chat">{L.toChat}</Link>
        </p>
      </div>
    );
  }

  const all = lang === "en" ? TOOL_PAGES_EN : TOOL_PAGES;
  const others = all.filter((t) => t.slug !== tool.slug);

  return (
    <div className="policy-page tool-page" lang={lang}>
      <header className="policy-head">
        <Link to="/chat" className="policy-back">
          {L.back}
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
        <h2>{L.steps}</h2>
        <ol className="tool-steps">
          {tool.steps.map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ol>
      </section>

      <section>
        <h2>{L.example}</h2>
        <div className="tool-example">
          <p>
            <strong>{L.you}</strong> {tool.example.input}
          </p>
          <p>
            <strong>{L.sample}</strong> {tool.example.output}
          </p>
          <p className="tool-note">{L.note}</p>
        </div>
      </section>

      <section>
        <Link to="/chat" className="tool-cta">
          {L.cta}
        </Link>
      </section>

      <section>
        <h2>{L.faq}</h2>
        {/* WebPage + BreadcrumbList: Google aur AI search ko page ka dhaancha saaf dikhe. */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@graph": [
                {
                  "@type": "WebPage",
                  "@id": `https://www.sthamly.com${tool.path}#webpage`,
                  url: `https://www.sthamly.com${tool.path}`,
                  name: tool.title,
                  description: tool.description,
                  inLanguage: lang === "en" ? "en" : "hi",
                  isPartOf: { "@id": "https://www.sthamly.com/#website" },
                },
                {
                  "@type": "BreadcrumbList",
                  itemListElement: [
                    { "@type": "ListItem", position: 1, name: "Sthamly", item: "https://www.sthamly.com/" },
                    { "@type": "ListItem", position: 2, name: tool.h1, item: `https://www.sthamly.com${tool.path}` },
                  ],
                },
              ],
            }),
          }}
        />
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
        <h2>{L.more}</h2>
        <ul className="tool-links">
          {others.map((t) => (
            <li key={t.slug}>
              <Link to={t.path}>{t.h1}</Link>
            </li>
          ))}
        </ul>
      </section>

      <PolicyLinks lang={lang} />
    </div>
  );
}
