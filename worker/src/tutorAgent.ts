// Sthamly AI Worker — कॉलेज ट्यूटर एजेंट की पहचान. नाम में Tutor / Teacher / Study (या उनके हिंदी रूप) हो
// तो एजेंट पर कॉलेज ट्यूटर वाले नियम लगते हैं: स्टेप-बाय-स्टेप समझाना, पूरा असाइनमेंट न लिखना, खबर बंद.
// यह नाम से चलता है, इसलिए पुराने और नए दोनों एजेंट पर बिना DB बदले लागू होता है।

const TUTOR_NAME_RE = /tutor|ट्यूटर|teacher|टीचर|study|स्टडी/i;

export function isTutorAgentName(name: string | null | undefined): boolean {
  if (typeof name !== "string") return false;
  return TUTOR_NAME_RE.test(name);
}
