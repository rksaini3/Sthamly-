// Sthamly AI web: custom agent ke liye khabar ka vishay. Agent ka naam aur nirdesh padhkar sabse milta-julta vishay chunte hain.
// Koi shabd na mile to "general". Vishay wahi hain jo server ke /api/news mein hain.

export type NewsTopic = "general" | "legal" | "financial" | "farmer" | "study" | "seller";

const RULES: ReadonlyArray<{ topic: NewsTopic; words: RegExp }> = [
  { topic: "legal", words: /वकील|कानून|अदालत|कोर्ट|नोटिस|शिकायत|legal|law|lawyer|advocate|court|notice/i },
  { topic: "financial", words: /शेयर|निवेश|बाज़ार|बाजार|आर्थिक|बैंक|बजट|टैक्स|stock|share|invest|market|finance|financial|bank|budget|tax|money/i },
  { topic: "farmer", words: /किसान|खेती|मंडी|फसल|farm|crop|mandi|agri/i },
  { topic: "study", words: /पढ़ाई|पढ़ा|छात्र|परीक्षा|पेपर|निबंध|स्कूल|कॉलेज|student|study|exam|school|college|essay|paper/i },
  { topic: "seller", words: /दुकान|विक्रेता|बिज़नेस|बिजनेस|व्यापार|प्रोडक्ट|लिस्टिंग|सेल|shop|seller|business|sales|product|listing|meesho|amazon|flipkart/i },
];

export function newsTopicFor(text: string): NewsTopic {
  for (const rule of RULES) {
    if (rule.words.test(text)) return rule.topic;
  }
  return "general";
}
