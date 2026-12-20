// Sthamly: अक्सर पूछे जाने वाले सवाल. जवाब साइट की असली सुविधाओं और नीतियों से मेल खाते हैं.
// यही सवाल-जवाब FAQPage schema में भी जाते हैं, इसलिए दोनों एक साथ बदलें.

import { useEffect } from "react";
import { Link } from "react-router-dom";
import { PolicyLinks } from "../components/PolicyLinks";
import type { Lang } from "../lib/seo";
import "./PolicyPage.css";

export const FAQS: Array<{ q: string; a: string }> = [
  {
    q: "Sthamly क्या है?",
    a: "Sthamly AI एजेंट बनाने का प्लेटफ़ॉर्म है। आप अपने काम के लिए अपना एजेंट बनाते हैं (नाम, काम के निर्देश और भाषा), Gmail, Calendar, Sheets जैसे ऐप जोड़ते हैं और हिंदी, हिंग्लिश या English में उससे काम करवाते हैं। दुकानदार, सेलर, क्रिएटर, छात्र और स्टार्टअप, सब इसे अपने काम के लिए इस्तेमाल कर सकते हैं।",
  },
  {
    q: "इसे चलाने के लिए अंग्रेज़ी आनी चाहिए?",
    a: "नहीं। पूरा ऐप हिंदी और हिंग्लिश में है। आप जैसे बोलते हैं वैसे ही लिख सकते हैं।",
  },
  {
    q: "शुरू कैसे करें?",
    a: "sthamly.com पर जाकर चैट शुरू करें। लॉग-इन के लिए WhatsApp OTP, ईमेल या Google में से कोई एक चुनें। कुछ सुविधाएँ बिना लॉग-इन के भी चलती हैं।",
  },
  {
    q: "प्रोडक्ट फ़ोटो का बैकग्राउंड कैसे बदलें?",
    a: "\"फ़ोटो और लिस्टिंग\" पेज (sthamly.com/create) पर प्रोडक्ट की फ़ोटो डालें और सफ़ेद बैकग्राउंड का विकल्प चुनें। साफ़ रोशनी वाली फ़ोटो से नतीजे बेहतर आते हैं।",
  },
  {
    q: "ऑनलाइन बिक्री के लिए प्रोडक्ट का टाइटल और विवरण कैसे लिखवाएँ?",
    a: "चैट में प्रोडक्ट का नाम, मुख्य खूबियाँ और कीमत लिखें। Sthamly सर्च में आने वाला टाइटल और विवरण बनाएगा। लिस्टिंग में डालने से पहले उसे एक बार ज़रूर जाँच लें।",
  },
  {
    q: "ऑफ़र पोस्टर और WhatsApp पेमेंट रिमाइंडर कैसे बनाएँ?",
    a: "चैट में ऑफ़र की जानकारी लिखें, जैसे छूट, तारीख़ और सामान। पोस्टर या संदेश का ड्राफ़्ट बन जाएगा, जिसे आप कॉपी करके WhatsApp पर भेज सकते हैं।",
  },
  {
    q: "क्या AI के जवाब हमेशा सही होते हैं?",
    a: "नहीं। AI गलत भी हो सकता है। कानूनी, टैक्स, सरकारी आवेदन या बड़े पैसे के फ़ैसले से पहले किसी योग्य व्यक्ति, जैसे CA या वकील, से पुष्टि करें।",
  },
  {
    q: "भुगतान कैसे होता है और प्लान कैसे बंद करें?",
    a: "भुगतान Razorpay के ज़रिए होता है। प्लान और कीमतें sthamly.com/plans पर लिखी हैं। आप प्लान कभी भी बंद कर सकते हैं, और बंद करने के बाद अगले महीने का पैसा नहीं कटेगा।",
  },
  {
    q: "पैसे वापस (रिफ़ंड) कैसे माँगें?",
    a: "भुगतान के 7 दिन के अंदर रिफ़ंड माँगा जा सकता है, बशर्ते उस महीने के क्रेडिट का 20% से कम इस्तेमाल हुआ हो। स्वीकृत रिफ़ंड उसी भुगतान के तरीके पर 7 कार्य दिवस में लौटेगा। पूरी नीति रिफ़ंड पेज पर है।",
  },
  {
    q: "मेरी चैट और फ़ोटो कितने समय तक रहती हैं?",
    a: "चैट और अपलोड की गई तस्वीरें व PDF 12 महीने तक रखी जाती हैं, फिर अपने-आप हट जाती हैं। पूरी जानकारी गोपनीयता नीति में है।",
  },
  {
    q: "खाता कैसे हटाएँ?",
    a: "info@sthamly.com पर ईमेल करें, या WhatsApp पर +91 7266088920 पर लिखें। जिस नंबर या ईमेल से खाता है, वही लिखें। खाता बंद होने के बाद निजी जानकारी और चैट 30 दिन में हटा दी जाती है।",
  },
  {
    q: "Android app और वेबसाइट में क्या फ़र्क है?",
    a: "Android app में हिसाब (खाता-बही) और पोस्टर जैसी मुफ़्त सुविधाएँ हैं, और उसका डेटा सिर्फ़ आपके फ़ोन में रहता है। भुगतान वाली सुविधाएँ और AI चैट sthamly.com पर हैं।",
  },
  {
    q: "सहायता कब मिलती है?",
    a: "सोमवार से शनिवार, सुबह 10 बजे से शाम 7 बजे तक (IST)। रविवार और सार्वजनिक छुट्टी पर सहायता बंद रहती है। WhatsApp: +91 7266088920, ईमेल: info@sthamly.com।",
  },
];

// English FAQ. Refund, data retention aur account deletion ke jawab legal review ke baad hi English mein final maane jaayein.
export const FAQS_EN: Array<{ q: string; a: string }> = [
  {
    q: "What is Sthamly?",
    a: "Sthamly is an AI agent creation platform. You create your own agent for your work (a name, instructions and a language), connect apps like Gmail, Calendar and Sheets, and get work done in Hindi, Hinglish or English. Shopkeepers, sellers, creators, students and startups can all use it.",
  },
  {
    q: "Do I need to know English to use it?",
    a: "No. The app is in Hindi and Hinglish, and you can also chat in English. Write the way you speak.",
  },
  {
    q: "How do I get started?",
    a: "Start a chat at sthamly.com. To log in, choose WhatsApp OTP, email or Google. Some features work without logging in.",
  },
  {
    q: "How do I change the background of a product photo?",
    a: "Go to the Photos and listings page (sthamly.com/create), upload the product photo and choose the white background option. Clear, well-lit photos give better results.",
  },
  {
    q: "How do I get a product title and description written for my online listing?",
    a: "In the chat, write the product name, main features and price. Sthamly will write a title and description that are easy to find in search. Check it once before you paste it into your listing.",
  },
  {
    q: "How do I make an offer poster and a WhatsApp payment reminder?",
    a: "In the chat, write the offer details, such as the discount, the date and the product. You will get a draft of the poster text or the message, which you can copy and send on WhatsApp.",
  },
  {
    q: "Are the AI answers always correct?",
    a: "No. AI can make mistakes. Before any legal, tax, government form or big money decision, check with a qualified person, such as a CA or a lawyer.",
  },
  {
    q: "How does payment work, and how do I stop a plan?",
    a: "Payments are made through Razorpay. Plans and prices are on sthamly.com/plans. You can stop a plan at any time, and after you stop it, the next month's amount will not be charged.",
  },
  {
    q: "How do I ask for a refund?",
    a: "You can request a refund within 7 days of payment, provided less than 20% of that month's credits have been used. Approved refunds go back to the same payment method within 7 working days. The full policy is on the refund page.",
  },
  {
    q: "How long are my chats and photos kept?",
    a: "Chats and uploaded photos and PDFs are kept for 12 months and then removed automatically. The full details are in the privacy policy.",
  },
  {
    q: "How do I delete my account?",
    a: "Email info@sthamly.com, or send a WhatsApp message to +91 7266088920. Use the same phone number or email that the account is linked to. Personal data and chats are removed within 30 days after the account is closed.",
  },
  {
    q: "What is the difference between the Android app and the website?",
    a: "The Android app has free features such as the ledger (hisaab) and posters, and its data stays only on your phone. Paid features and the AI chat are on sthamly.com.",
  },
  {
    q: "When can I get support?",
    a: "Monday to Saturday, 10:00 AM to 7:00 PM IST. Support is closed on Sundays and public holidays. WhatsApp: +91 7266088920, email: info@sthamly.com.",
  },
];

const LABELS = {
  hi: { back: "← चैट पर वापस", title: "अक्सर पूछे जाने वाले सवाल" },
  en: { back: "← Back to chat", title: "Frequently asked questions" },
} as const;

export function FaqPage({ lang = "hi" }: { lang?: Lang }) {
  const list = lang === "en" ? FAQS_EN : FAQS;
  const L = LABELS[lang];

  useEffect(() => {
    const el = document.createElement("script");
    el.type = "application/ld+json";
    el.id = "faq-jsonld";
    el.textContent = JSON.stringify({
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: list.map((f) => ({
        "@type": "Question",
        name: f.q,
        acceptedAnswer: { "@type": "Answer", text: f.a },
      })),
    });
    document.head.appendChild(el);
    return () => {
      el.remove();
    };
  }, [list]);

  return (
    <div className="policy-page">
      <header className="policy-head">
        <Link to="/chat" className="policy-back">
          {L.back}
        </Link>
        <h1>{L.title}</h1>
      </header>
      <article className="faq-list">
        {list.map((f) => (
          <details key={f.q} className="faq-item">
            <summary>{f.q}</summary>
            <p>{f.a}</p>
          </details>
        ))}
      </article>
      <PolicyLinks lang={lang} />
    </div>
  );
}
