// Sthamly: नीति पेज के links, हर जगह के footer में (Razorpay और सार्वजनिक दिखने के लिए).
import { Link } from "react-router-dom";
import "../pages/PolicyPage.css";

export function PolicyLinks() {
  return (
    <nav className="policy-links" aria-label="नीतियाँ">
      <Link to="/terms">नियम और शर्तें</Link>
      <Link to="/privacy">गोपनीयता</Link>
      <Link to="/refund">रिफंड</Link>
      <Link to="/delete-account">खाता हटाएँ</Link>
      <Link to="/faq">सवाल-जवाब</Link>
      <Link to="/contact">संपर्क</Link>
      <Link to="/plans">प्लान</Link>
      <Link to="/seo-tools">SEO टूल्स</Link>
    </nav>
  );
}
