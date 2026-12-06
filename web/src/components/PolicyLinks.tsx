// Sthamly: नीति पेज के links, हर जगह के footer में (Razorpay और सार्वजनिक दिखने के लिए).
// English pages par English labels. Policy pages abhi sirf Hindi mein hain (English version legal review ke baad).
import { Link } from "react-router-dom";
import type { Lang } from "../lib/seo";
import "../pages/PolicyPage.css";

export function PolicyLinks({ lang = "hi" }: { lang?: Lang }) {
  if (lang === "en") {
    return (
      <nav className="policy-links" aria-label="Policies">
        <Link to="/terms">Terms</Link>
        <Link to="/privacy">Privacy</Link>
        <Link to="/refund">Refund</Link>
        <Link to="/delete-account">Delete account</Link>
        <Link to="/en/faq">FAQ</Link>
        <Link to="/contact">Contact</Link>
        <Link to="/plans">Plans</Link>
      </nav>
    );
  }
  return (
    <nav className="policy-links" aria-label="नीतियाँ">
      <Link to="/terms">नियम और शर्तें</Link>
      <Link to="/privacy">गोपनीयता</Link>
      <Link to="/refund">रिफंड</Link>
      <Link to="/delete-account">खाता हटाएँ</Link>
      <Link to="/faq">सवाल-जवाब</Link>
      <Link to="/contact">संपर्क</Link>
      <Link to="/plans">प्लान</Link>
      <a href="/blog">ब्लॉग</a>
    </nav>
  );
}
