// Sthamly: Google sitelink ke English landing pages (Work, Studio). Copy yahin hai.
// Koi company ka naam nahi. Title aur description lib/seo.ts ke PAGES_EN mein hain.

import { useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import { PolicyLinks } from "../components/PolicyLinks";
import "./PolicyPage.css";

export interface SitelinkContent {
  h1: string;
  intro: string;
  // list: chhoti bullet list (optional). to/linkText: section ke neeche link (optional).
  sections: Array<{ h2: string; p: string; list?: string[]; to?: string; linkText?: string }>;
}

// Dusre public pages ke links, har page ke neeche (internal linking aur Google sitelinks ke liye).
export const SITE_PAGES: ReadonlyArray<{ to: string; label: string }> = [
  { to: "/en/create-ai-agent", label: "Create AI Agent" },
  { to: "/en/explore-ai-agents", label: "Explore AI Agents" },
  { to: "/en/how-it-works", label: "How Sthamly Works" },
  { to: "/en/ai-agents-for-business", label: "AI Agents for Business" },
  { to: "/en/pricing", label: "Pricing & Plans" },
  { to: "/en/about", label: "About Sthamly" },
];

export const WORK_EN: SitelinkContent = {
  h1: "The AI Agent for Work",
  intro:
    "Sthamly gets everyday business work done. Choose the task, add a few details, and get the text in Hindi, Hinglish or English.",
  sections: [
    { h2: "Product listings", p: "Titles, descriptions and key points for your products.", to: "/en/tools/product-listing", linkText: "Write a product listing" },
    { h2: "Shop ads", p: "Short ad text for a shop board, pamphlet or local notice.", to: "/en/tools/shop-ad", linkText: "Write shop ad text" },
    { h2: "Payment reminders", p: "Polite WhatsApp messages to remind customers about payment.", to: "/en/tools/whatsapp-payment-reminder", linkText: "Write a payment reminder" },
  ],
};

export const STUDIO_EN: SitelinkContent = {
  h1: "Studio",
  intro:
    "Create Reels scripts, YouTube titles, social media captions and edited product photos in one tap.",
  sections: [
    { h2: "Reels and captions", p: "Reel scripts, Instagram captions and hashtags.", to: "/en/tools/instagram-caption", linkText: "Write captions and hashtags" },
    { h2: "Product photos", p: "Put your product on a clean white background.", to: "/en/tools/product-photo-white-background", linkText: "Make a white background" },
  ],
};

export function SitelinkPage({ content }: { content: SitelinkContent }) {
  const { pathname } = useLocation();
  const others = SITE_PAGES.filter((x) => x.to !== pathname.replace(/\/+$/, ""));
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);
  return (
    <main className="policy-page">
      <header className="policy-head">
        <h1>{content.h1}</h1>
      </header>
      <section>
        <p>{content.intro}</p>
      </section>
      {content.sections.map((s) => (
        <section key={s.h2}>
          <h2>{s.h2}</h2>
          <p>{s.p}</p>
          {s.list && (
            <ul>
              {s.list.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          )}
          {s.to && s.linkText && (
            <p>
              <Link to={s.to}>{s.linkText}</Link>
            </p>
          )}
        </section>
      ))}
      <section>
        <p>
          <Link to="/chat">Start a chat with Sthamly</Link>
        </p>
      </section>
      <nav aria-label="More about Sthamly">
        <h2>More about Sthamly</h2>
        <ul>
          {others.map((x) => (
            <li key={x.to}>
              <Link to={x.to}>{x.label}</Link>
            </li>
          ))}
        </ul>
      </nav>
      <PolicyLinks lang="en" />
    </main>
  );
}
