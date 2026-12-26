// Sthamly AI web: custom agent ke liye khabar ka vishay. Agent ka naam aur nirdesh padhkar sabse milta-julta vishay chunte hain.
// Koi shabd na mile to "general". Vishay wahi hain jo server ke /api/news mein hain.

export type NewsTopic = "general" | "legal";

const RULES: ReadonlyArray<{ topic: NewsTopic; words: RegExp }> = [
  { topic: "legal", words: /वकील|कानून|अदालत|कोर्ट|नोटिस|शिकायत|legal|law|lawyer|advocate|court|notice/i },
];

export function newsTopicFor(text: string): NewsTopic {
  for (const rule of RULES) {
    if (rule.words.test(text)) return rule.topic;
  }
  return "general";
}
