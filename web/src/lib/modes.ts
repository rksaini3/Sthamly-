// Sthamly AI web: role mode (सामान्य, दुकान, पढ़ाई, कानूनी, क्रिएटर).
// Abhi ye sirf UI hai: mode chip badalta hai aur suggestion cards dikhte hain.
// Server ko mode ka alag field bhejna Phase 1 ke agle kadam mein hoga (worker/src/routes/chat.ts).

export type ModeKey = "general" | "shop" | "study" | "legal" | "creator" | "farmer" | "govt" | "science" | "technology" | "business";

export interface ModeDef {
  key: ModeKey;
  label: string;
  // Kuch modes mein upar ek chhota disclaimer dikhta hai.
  note: string | null;
  suggestions: readonly string[];
}

export const MODES: readonly ModeDef[] = [
  {
    key: "general",
    label: "सामान्य",
    note: null,
    suggestions: [
      "किसी विषय को आसान भाषा में समझाओ",
      "मेरे लिए एक ईमेल का ड्राफ़्ट बनाओ",
      "मुझे एक छोटी प्रेरक कहानी सुनाओ",
      "रोज़ की दिनचर्या का सरल सुझाव दो",
    ],
  },
  {
    key: "shop",
    label: "दुकान",
    note: null,
    suggestions: [
      "आज के ऑफ़र का WhatsApp मैसेज लिखो",
      "एक सरल बिल का ढाँचा बनाओ",
      "उधार वाले ग्राहकों को याद दिलाने का मैसेज लिखो",
      "दुकान के लिए पोस्टर का विचार दो",
    ],
  },
  {
    key: "study",
    label: "पढ़ाई",
    note: null,
    suggestions: [
      "न्यूटन का पहला नियम आसान भाषा में समझाओ",
      "मेरे विषय पर 5 MCQ बनाओ, जवाब के साथ",
      "इस अध्याय के नोट्स का सारांश दो",
      "परीक्षा के लिए पढ़ाई का टाइम-टेबल बनाओ",
    ],
  },
  {
    key: "science",
    label: "विज्ञान",
    note: null,
    suggestions: [
      "प्रकाश संश्लेषण आसान भाषा में समझाओ",
      "घर पर करने वाला एक सरल विज्ञान प्रयोग बताओ",
      "दो चीज़ों में क्या फ़र्क है, टेबल बनाकर बताओ",
      "इस हफ़्ते की एक रोचक वैज्ञानिक खबर बताओ",
    ],
  },
  {
    key: "technology",
    label: "टेक्नोलॉजी",
    note: null,
    suggestions: [
      "AI क्या है, आसान भाषा में समझाओ",
      "फ़ोन की स्टोरेज कैसे खाली करें, कदम बताओ",
      "ऑनलाइन धोखे से बचने के 5 तरीके बताओ",
      "दो फ़ोन में से कौन सा बेहतर है, तुलना करो",
    ],
  },
  {
    key: "business",
    label: "बिज़नेस",
    note: "टैक्स और GST के नियम बदलते हैं। अंतिम फ़ैसले से पहले CA या वकील से पुष्टि करें।",
    suggestions: [
      "मेरे प्रोडक्ट का सही दाम और मुनाफ़ा निकालो",
      "छोटे काम के लिए एक सरल बिज़नेस प्लान बनाओ",
      "ग्राहक को एक छोटा प्रस्ताव लिखो",
      "GST बिल में क्या-क्या होना चाहिए, आसान भाषा में बताओ",
    ],
  },
  {
    key: "legal",
    label: "कानूनी",
    note: "यह कानूनी सलाह नहीं है। अंतिम फ़ैसले से पहले वकील से सलाह लें।",
    suggestions: [
      "किराएदार को नोटिस का ड्राफ़्ट बनाओ",
      "शिकायत पत्र का सरल ढाँचा बनाओ",
      "कानूनी शब्दों का आसान मतलब बताओ",
      "एक आवेदन पत्र का प्रारूप दो",
    ],
  },
  {
    key: "farmer",
    label: "किसान",
    note: "मंडी भाव और मौसम का लाइव डेटा अभी नहीं जुड़ा। आज का भाव और मौसम आधिकारिक स्रोत से जाँचें।",
    suggestions: [
      "मेरी फ़सल का आज का मंडी भाव कहाँ देखूँ",
      "इस हफ़्ते खेत में क्या काम करूँ",
      "पत्तों पर धब्बे दिख रहे हैं, क्या हो सकता है",
      "मेरे राज्य की किसान योजनाएँ बताओ",
    ],
  },
  {
    key: "govt",
    label: "सरकारी काम",
    note: "योजना और नियम बदलते रहते हैं। अंतिम जानकारी आधिकारिक सरकारी वेबसाइट पर जाँचें।",
    suggestions: [
      "मेरे लिए सरकारी योजनाएँ बताओ",
      "इस सरकारी फ़ॉर्म को भरने में मदद करो",
      "इस काम के लिए ज़रूरी दस्तावेज़ों की सूची दो",
      "सरकारी दफ़्तर में देरी की शिकायत कहाँ करें",
    ],
  },
  {
    key: "creator",
    label: "क्रिएटर",
    note: null,
    suggestions: [
      "Reel के लिए 3 hook लाइन लिखो",
      "इस विषय पर Hinglish caption बनाओ",
      "YouTube thumbnail का टेक्स्ट सुझाओ",
      "एक 30 सेकंड की स्क्रिप्ट लिखो",
    ],
  },
];

// Rol se chat ka mode. Jin rolon ka apna mode nahi, unka mode 'general' hai (ajnaat mode server ko nahi jaata).
export function modeForRole(role: string): ModeKey {
  return MODES.some((m) => m.key === role) ? (role as ModeKey) : "general";
}

export function findMode(key: ModeKey): ModeDef {
  // MODES हमेशा भरा रहता है, इसलिए पहला मोड fallback है।
  return MODES.find((m) => m.key === key) ?? MODES[0]!;
}