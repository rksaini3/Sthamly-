// Sthamly: सार्वजनिक नीति पेज (शर्तें, गोपनीयता, रिफंड, संपर्क). बिना लॉग-इन के खुलते हैं।
// पीले [ ] वाले हिस्से व्यवसाय की असली जानकारी हैं (कानूनी नाम, पता, समय-सीमा, शिकायत अधिकारी)।
// ये भरे बिना पेज को सार्वजनिक (merge) न करें, क्योंकि Razorpay की स्वीकृति इन्हीं पर निर्भर है।

import { useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { applyAnalyticsConsent, readCookieChoice, writeCookieChoice } from "../lib/cookieConsent";
import { PolicyLinks } from "../components/PolicyLinks";
import { FEEDBACK_EMAIL, SUPPORT_WHATSAPP, feedbackHref, supportHref } from "../lib/support";
import "./PolicyPage.css";

export type PolicyKind = "terms" | "privacy" | "refund" | "contact" | "delete";

// भरने वाली जगह: पीले में दिखती है, ताकि छूटे हुए हिस्से नज़र आएँ।
function Todo({ children }: { children: ReactNode }) {
  return <mark className="policy-todo">[{children}]</mark>;
}

function Sections({ items }: { items: Array<[string, ReactNode]> }) {
  return (
    <>
      {items.map(([title, body], i) => (
        <section key={title}>
          <h2>
            {i + 1}. {title}
          </h2>
          <p>{body}</p>
        </section>
      ))}
    </>
  );
}

function TermsBody() {
  return (
    <Sections
      items={[
        [
          "सेवा के बारे में",
          "Sthamly दुकानदारों और छोटे कारोबारियों के लिए हिंदी और हिंग्लिश में AI सहायक है। यह जवाब देता है, फ़ॉर्म भरने में मदद करता है, बाज़ार भाव बताता है और तस्वीर से जानकारी भरने में मदद करता है।",
        ],
        [
          "खाता",
          "आप WhatsApp OTP, ईमेल या Google से लॉग-इन कर सकते हैं। आप सही जानकारी देंगे और अपने खाते की सुरक्षा का ध्यान रखेंगे।",
        ],
        [
          "प्लान और क्रेडिट",
          <>
            फ़्री उपयोग की एक सीमा है। मासिक प्लान (बेसिक, प्रो, सुपर) और बूस्टर पैक से अतिरिक्त क्रेडिट मिलते हैं।
            क्रेडिट का हिसाब सर्वर पर रखा जाता है। कीमतें और सीमाएँ <Link to="/plans">प्लान पेज</Link> पर लिखी हैं।
          </>,
        ],
        [
          "AI के जवाब",
          "जवाब AI से बनते हैं, और ग़लत भी हो सकते हैं। कानूनी, टैक्स, सरकारी आवेदन या बड़े पैसे के फ़ैसले से पहले किसी योग्य व्यक्ति (जैसे CA या वकील) से पुष्टि करें। बाज़ार भाव और GST की जानकारी उसी तारीख़ तक सही मानें जिस तारीख़ के स्रोत से वह ली गई है।",
        ],
        [
          "एक्सपर्ट",
          "CSC केंद्र, CA और वकील जैसे एक्सपर्ट स्वतंत्र पार्टनर हैं। उनकी सेवा, फ़ीस और सलाह की ज़िम्मेदारी उन्हीं की है। Sthamly उनके काम की गारंटी नहीं देता।",
        ],
        [
          "उपयोग पर रोक",
          "गैरकानूनी काम, दूसरों की जानकारी का दुरुपयोग, स्वचालित तरीकों (bots) से ज़रूरत से ज़्यादा अनुरोध, या सेवा को नुकसान पहुँचाना मना है।",
        ],
        [
          "ज़िम्मेदारी की सीमा",
          "सेवा जैसी है वैसी दी जाती है। कानून की अनुमति की हद तक, Sthamly की ज़िम्मेदारी उस महीने के भुगतान से ज़्यादा नहीं होगी।",
        ],
        [
          "लागू कानून",
          <>
            इन शर्तों पर भारत के कानून लागू होंगे। विवाद का क्षेत्र गोंडा (उत्तर प्रदेश) की अदालतें होंगी।
          </>,
        ],
        ["बदलाव", "ये शर्तें बदली जा सकती हैं। बड़े बदलाव ऐप में बताए जाएँगे।"],
        [
          "संपर्क",
          <>
            सवाल हों तो <Link to="/contact">संपर्क पेज</Link> पर लिखें।
          </>,
        ],
      ]}
    />
  );
}

function PrivacyBody() {
  return (
    <Sections
      items={[
        [
          "कौन सी जानकारी ली जाती है",
          "फ़ोन नंबर (WhatsApp OTP के लिए), ईमेल और नाम (अगर आप दें), चैट के संदेश, अपलोड की गई तस्वीरें और PDF, और प्लान व भुगतान की स्थिति। भुगतान के कार्ड या बैंक की जानकारी Razorpay के पास रहती है, Sthamly उसे नहीं रखता।",
        ],
        [
          "जानकारी किसलिए",
          "लॉग-इन, जवाब बनाना, क्रेडिट का हिसाब, सुरक्षा (दुरुपयोग रोकना) और सहायता।",
        ],
        [
          "सेवा देने वाले तीसरे पक्ष",
          "Supabase (डेटाबेस), Cloudflare (सर्वर), Razorpay (भुगतान), WhatsApp/Meta (OTP और एक्सपर्ट से संपर्क), Google (Google लॉग-इन और Google Analytics, जिससे पेज देखे जाने की गिनती होती है; IP पता छोटा कर दिया जाता है) और AI सेवाएँ (जैसे Groq, Gemini, Tavily)। इन्हें सिर्फ़ सेवा चलाने लायक जानकारी मिलती है।",
        ],
        [
          "एक्सपर्ट से संपर्क",
          "आपका सवाल सिर्फ़ उसी एक्सपर्ट को जाता है जिसे आप चुनते हैं, और आपकी सहमति से।",
        ],
        [
          "कितने समय तक रखा जाता है",
          <>
            चैट और अपलोड की गई तस्वीरें व PDF 12 महीने तक रखी जाती हैं, फिर अपने-आप हटा दी जाती हैं। खाता बंद करने पर
            निजी जानकारी और चैट 30 दिन में हटाई जाएगी। भुगतान से जुड़े रिकॉर्ड कानून में जितने समय तक ज़रूरी हैं, उतने
            समय रखे जा सकते हैं।
          </>,
        ],
        [
          "फ़ोन के अंदर का डेटा (Android app)",
          "Android app में हिसाब (खाता-बही) और पोस्टर का डेटा सिर्फ़ आपके फ़ोन में रहता है, हमारे सर्वर पर नहीं जाता। app अनइंस्टॉल करने पर यह मिट जाता है।",
        ],
        [
          "आपके अधिकार",
          <>
            आप अपनी जानकारी देख, सुधार या हटवा सकते हैं। खाता हटाने के लिए <Link to="/delete-account">खाता हटाने का
            पेज</Link> देखें। बाकी सवालों के लिए <Link to="/contact">संपर्क पेज</Link> पर लिखें।
          </>,
        ],
        [
          "सुरक्षा",
          "कनेक्शन HTTPS पर चलता है, डेटाबेस तक पहुँच सीमित है, और पासवर्ड सुरक्षित रूप से hash करके रखे जाते हैं। कोई भी प्रणाली 100% सुरक्षित होने की गारंटी नहीं देती।",
        ],
        [
          "Cookies और स्थानीय संग्रह",
          <>
            Login session आपके browser के localStorage में रहता है, cookie में नहीं। पेज देखे जाने की गिनती के लिए Google Analytics (GA4)
            अपनी cookies (जैसे _ga) लगाता है; विज्ञापन के लिए कोई डेटा नहीं जाता। आप इसे नीचे के बटन से बंद कर सकते हैं। पेमेंट के समय
            Razorpay अपनी तकनीकी cookies लगा सकता है, जो उसकी नीति के अनुसार चलती हैं।
            <br />
            <AnalyticsToggle />
          </>,
        ],
        ["बच्चे", "यह सेवा 18 साल से कम उम्र के लोगों के लिए नहीं है।"],
        [
          "शिकायत अधिकारी",
          <>
            Raja Saini, info@sthamly.com, +91 7266088920
          </>,
        ],
      ]}
    />
  );
}

function AnalyticsToggle() {
  const [off, setOff] = useState(() => readCookieChoice() === "essential");
  return (
    <button
      type="button"
      onClick={() => {
        const choice = off ? "all" : "essential";
        writeCookieChoice(choice);
        applyAnalyticsConsent(choice);
        setOff(!off);
      }}
    >
      {off ? "Analytics चालू करें" : "Analytics बंद करें"}
    </button>
  );
}

function RefundBody() {
  return (
    <Sections
      items={[
        [
          "मासिक प्लान (बेसिक, प्रो, सुपर)",
          "आप कभी भी प्लान बंद कर सकते हैं। बंद करने के बाद अगले महीने का भुगतान नहीं कटेगा। चालू महीने के लिए रिफंड की नीति नीचे है।",
        ],
        [
          "रिफंड कब मिलेगा",
          <>
            भुगतान के 7 दिन के अंदर रिफंड माँगा जा सकता है, बशर्ते उस महीने के क्रेडिट का इस्तेमाल 20% से कम हुआ हो।
          </>,
        ],
        [
          "बूस्टर पैक",
          <>
            बूस्टर पैक के क्रेडिट कभी expire नहीं होते। बूस्टर पैक का रिफंड नहीं होगा। सिर्फ़ तकनीकी गड़बड़ी (जैसे पैसा कटा
            पर क्रेडिट नहीं आया) में रिफंड या क्रेडिट मिलेगा।
          </>,
        ],
        [
          "रिफंड का तरीका",
          <>
            स्वीकृत रिफंड उसी भुगतान के तरीके पर Razorpay के ज़रिए 7 कार्य दिवस में लौटाया जाएगा।
          </>,
        ],
        [
          "रिफंड कैसे माँगें",
          <>
            <Link to="/contact">संपर्क पेज</Link> पर अपना फ़ोन या ईमेल और भुगतान की जानकारी भेजें।
          </>,
        ],
      ]}
    />
  );
}

function ContactBody() {
  const wa = supportHref();
  const mail = feedbackHref();
  return (
    <dl className="policy-contact">
      <dt>सहायता (WhatsApp)</dt>
      <dd>
        {wa !== null ? (
          <a href={wa} target="_blank" rel="noopener noreferrer">
            +91 {SUPPORT_WHATSAPP}
          </a>
        ) : (
          <Todo>WhatsApp नंबर</Todo>
        )}
      </dd>
      <dt>ईमेल</dt>
      <dd>{mail !== null ? <a href={mail}>{FEEDBACK_EMAIL}</a> : <Todo>ईमेल</Todo>}</dd>
      <dt>कानूनी नाम</dt>
      <dd>
        Sthamly Technologies (मालिक: Raja Saini)
      </dd>
      <dt>पता</dt>
      <dd>
        शंकर पुरी, कमता, लखनऊ, उत्तर प्रदेश 226028
      </dd>
      <dt>सहायता का समय</dt>
      <dd>
        सोमवार से शनिवार, सुबह 10 बजे से शाम 7 बजे तक (IST)। रविवार और सार्वजनिक छुट्टी पर बंद।
      </dd>
      <dt>शिकायत अधिकारी</dt>
      <dd>
        Raja Saini, info@sthamly.com, +91 7266088920
      </dd>
      <dt>प्लान और कीमतें</dt>
      <dd>
        <Link to="/plans">प्लान पेज देखें</Link>
      </dd>
    </dl>
  );
}

function DeleteBody() {
  return (
    <Sections
      items={[
        [
          "कैसे माँगें",
          <>
            info@sthamly.com पर ईमेल करें, या WhatsApp <a href={supportHref() ?? undefined}>+91 {SUPPORT_WHATSAPP}</a> पर लिखें।
            जिस फ़ोन नंबर या ईमेल से खाता है, वही लिखें।
          </>,
        ],
        [
          "क्या हटेगा",
          "आपकी प्रोफ़ाइल, चैट, अपलोड की गई तस्वीरें और PDF, नोटबुक और शेड्यूल। खाता बंद होने के बाद यह 30 दिन में हटा दिया जाएगा।",
        ],
        [
          "क्या रहेगा",
          "भुगतान के रिकॉर्ड, जो कानून में जितने समय तक ज़रूरी हैं उतने समय रहेंगे। इनमें सिर्फ़ लेन-देन का हिसाब रहता है।",
        ],
        [
          "फ़ोन वाला डेटा",
          "Android app का हिसाब और पोस्टर का डेटा फ़ोन में रहता है। खाता हटाने से यह नहीं मिटता। app अनइंस्टॉल करने पर मिटेगा।",
        ],
      ]}
    />
  );
}

const PAGES: Record<PolicyKind, { title: string; body: ReactNode }> = {
  terms: { title: "नियम और शर्तें", body: <TermsBody /> },
  privacy: { title: "गोपनीयता नीति", body: <PrivacyBody /> },
  refund: { title: "रिफंड और रद्द करने की नीति", body: <RefundBody /> },
  contact: { title: "संपर्क", body: <ContactBody /> },
  delete: { title: "खाता हटाने का अनुरोध", body: <DeleteBody /> },
};

export function PolicyPage({ kind }: { kind: PolicyKind }) {
  const page = PAGES[kind];
  return (
    <div className="policy-page">
      <header className="policy-head">
        <Link to="/chat" className="policy-back">
          ← चैट पर वापस
        </Link>
        <h1>{page.title}</h1>
        <p className="policy-updated">
          आख़िरी अपडेट: 30 नवंबर 2026
        </p>
      </header>
      <article>{page.body}</article>
      <PolicyLinks />
    </div>
  );
}
