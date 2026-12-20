// Model khud tay karta hai ki sawal ka sahi jawab taaza (live) web jaankari par nirbhar hai ya nahi।
// Keyword list se bahar ke sawal (jaise "aaj ka bhaav" ki jagah "chandi kitni chal rahi hai") bhi pakde jaate hain।
// Galti ho to NO maan leta hai, taaki chat kabhi na ruke।
import type { Env } from "./env";
import { askGroqText } from "./providers/groq-text";

const MODEL = "openai/gpt-oss-120b";
const MIN_LENGTH = 8;

const SYSTEM =
  "उपयोगकर्ता का सवाल पढ़ें। अगर उसका सही जवाब बदलती या ताज़ा जानकारी पर निर्भर है "
  + "(जैसे आज का भाव या कीमत, मौसम, ताज़ा खबर, मौजूदा पद या व्यक्ति, नई सरकारी योजना या नियम, "
  + "टिकट या होटल की उपलब्धता, मैच का स्कोर, कुछ अभी चल रहा हो) तो केवल YES लिखें। "
  + "स्थिर ज्ञान, सलाह, लिखना, कोडिंग, गणित, बातचीत या राय के सवाल हों तो केवल NO लिखें।";

export function shouldJudgeSearch(message: string): boolean {
  return message.trim().length >= MIN_LENGTH;
}

export async function needsWebSearch(env: Env, message: string, signal: AbortSignal): Promise<boolean> {
  if (!shouldJudgeSearch(message)) return false;
  try {
    const verdict = await askGroqText(env, {
      model: MODEL,
      system: SYSTEM,
      user: message,
      maxTokens: 5,
      signal: AbortSignal.any([signal, AbortSignal.timeout(8_000)]),
    });
    return /^\s*YES\b/i.test(verdict);
  } catch {
    return false;
  }
}
