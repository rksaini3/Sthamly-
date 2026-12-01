// Sthamly: mufat SEO tools ki guide. Har tool ke liye kya kaam aata hai, kaise shuru karein, aur seedha link.
import { Link } from "react-router-dom";
import { PolicyLinks } from "../components/PolicyLinks";
import "./PolicyPage.css";

interface SeoTool {
  name: string;
  what: string;
  steps: string[];
  url: string;
  note?: string;
}

export const SEO_TOOLS: SeoTool[] = [
  {
    name: "Google Keyword Planner",
    what: "लोग Google पर क्या खोज रहे हैं, इसका अंदाज़ा देता है। हर कीवर्ड का खोज-आँकड़ा और प्रतिस्पर्धा दिखता है। अपने प्रोडक्ट या दुकान के लिए सही शब्द चुनने में मदद करता है।",
    steps: [
      "Google Ads खाते से साइन-इन करें (विज्ञापन चलाना ज़रूरी नहीं)।",
      "Tools में जाकर Keyword Planner खोलें।",
      "प्रोडक्ट का नाम या शहर डालें, और आने वाले शब्दों की खोज-मात्रा देखें।",
    ],
    url: "https://ads.google.com/home/tools/keyword-planner/",
    note: "हर कीवर्ड का आँकड़ा अनुमान होता है, पक्का नहीं।",
  },
  {
    name: "Bing Webmaster Tools",
    what: "Bing सर्च पर आपकी साइट कैसी दिख रही है, ये बताता है। साइट जोड़ने, sitemap भेजने और indexing की स्थिति देखने का काम यहीं होता है। Bing पर साइट दिखाने के लिए ज़रूरी है।",
    steps: [
      "Microsoft खाते से साइन-इन करें।",
      "अपनी साइट जोड़ें और मालिकाना हक़ की पुष्टि करें।",
      "sitemap.xml का लिंक सबमिट करें और errors देखते रहें।",
    ],
    url: "https://www.bing.com/webmasters",
  },
  {
    name: "Google Lighthouse और PageSpeed Insights",
    what: "पेज की स्पीड, accessibility, SEO और best practices का स्कोर देता है। मोबाइल और डेस्कटॉप दोनों के लिए। सुधार के सुझाव भी साथ में आते हैं।",
    steps: [
      "pagespeed.web.dev पर जाएँ।",
      "अपनी साइट का पूरा URL डालें और Analyze दबाएँ।",
      "मोबाइल स्कोर पर ध्यान दें, क्योंकि ज़्यादातर ग्राहक फ़ोन से खोजते हैं।",
    ],
    url: "https://pagespeed.web.dev/",
    note: "स्कोर हर बार थोड़ा बदल सकता है, इसलिए एक बार की जगह कुछ दिनों का रुझान देखें।",
  },
];

export function SeoToolsPage() {
  return (
    <div className="policy-page seo-tools-page">
      <header className="policy-head">
        <Link to="/" className="policy-back">
          ← होम पर वापस
        </Link>
        <h1>मुफ़्त SEO टूल्स</h1>
      </header>

      <section>
        <p>
          Google और Bing पर आपकी दुकान या प्रोडक्ट दिखाने के लिए ये तीन मुफ़्त टूल्स सबसे ज़रूरी हैं। इनमें से हर एक का काम अलग है: शब्द चुनना, साइट को सर्च इंजन तक पहुँचाना, और पेज की स्पीड सुधारना।
        </p>
      </section>

      {SEO_TOOLS.map((tool) => (
        <section key={tool.name}>
          <h2>{tool.name}</h2>
          <p>{tool.what}</p>
          <ol className="tool-steps">
            {tool.steps.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ol>
          {tool.note && <p className="tool-note">{tool.note}</p>}
          <p>
            <a className="tool-cta" href={tool.url} target="_blank" rel="noopener noreferrer">
              {tool.name} खोलें
            </a>
          </p>
        </section>
      ))}

      <section>
        <h2>अगला कदम</h2>
        <p>
          सर्च में आने के लिए Sthamly के छोटे टूल पेज भी देखें, जैसे{" "}
          <Link to="/meesho-title-generator">Meesho टाइटल जनरेटर</Link> और{" "}
          <Link to="/dukan-offer-poster-maker">दुकान का ऑफ़र पोस्टर</Link>।
        </p>
      </section>

      <PolicyLinks />
    </div>
  );
}
