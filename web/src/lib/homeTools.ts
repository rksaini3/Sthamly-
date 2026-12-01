// Sthamly AI web: home screen ki categories aur har category ke 4 tool cards.
// Har shabd teeno bhashaon mein: hi (Hindi), hinglish (Roman Hindi), en (English).
// Ye sirf list hai. Credit ki ginti worker karta hai, yahan kuch nahi.

import type { SupportedLanguage } from "./languages";

type Localized = Record<SupportedLanguage, string>;

export type HomeCategoryId = "voice" | "seller" | "general" | "shop" | "creator" | "study" | "legal" | "developer" | "research";

export interface HomeCategory {
  id: HomeCategoryId;
  label: Localized;
}

export type HomeIconName = "chat" | "image" | "doc" | "chart";

export interface HomeTool {
  id: string;
  title: Localized;
  hint: Localized;
  // Card dabane par input mein ye shuruaati text aata hai (bhasha ke hisaab se). Khaali ho to sirf focus.
  prompt: Localized;
  icon: HomeIconName;
  // Tasveer chahiye: card dabane par photo ka menu khulta hai.
  photo?: boolean;
}

export const HOME_CATEGORIES: HomeCategory[] = [
  { id: "voice", label: { hi: "बोलकर", hinglish: "Bolkar", en: "Voice" } },
  { id: "seller", label: { hi: "सेलर", hinglish: "Seller", en: "Seller" } },
  { id: "general", label: { hi: "सामान्य", hinglish: "Samanya", en: "General" } },
  { id: "shop", label: { hi: "दुकान", hinglish: "Dukaan", en: "Shop" } },
  { id: "creator", label: { hi: "क्रिएटर", hinglish: "Creator", en: "Creator" } },
  { id: "study", label: { hi: "पढ़ाई", hinglish: "Padhai", en: "Study" } },
  { id: "legal", label: { hi: "कानूनी", hinglish: "Kaanooni", en: "Legal" } },
  { id: "developer", label: { hi: "डेवलपर", hinglish: "Developer", en: "Developer" } },
  { id: "research", label: { hi: "रिसर्चर", hinglish: "Researcher", en: "Researcher" } },
];

export const HOME_TOOLS: Record<HomeCategoryId, HomeTool[]> = {
  voice: [],
  seller: [
    {
      id: "seller_green_screen",
      title: { hi: "सफ़ेद बैकग्राउंड", hinglish: "Safed background", en: "White background" },
      hint: { hi: "फ़ोटो का बैकग्राउंड साफ़ और सफ़ेद", hinglish: "Photo ka background saaf aur safed", en: "Clean white background for your photo" },
      prompt: { hi: "इस फ़ोटो का ग्रीन स्क्रीन साफ़ करके सफ़ेद बैकग्राउंड बनाओ। ", hinglish: "Is photo ka green screen saaf karke safed background banao. ", en: "Remove the green screen from this photo and make a clean white background. " },
      photo: true,
      icon: "image",
    },
    {
      id: "seller_model_wear",
      title: { hi: "मॉडल पर पहनाएं", hinglish: "Model par pehnayein", en: "Put on a model" },
      hint: { hi: "प्रोडक्ट को मॉडल पर दिखाएं", hinglish: "Product ko model par dikhayein", en: "Show your product on a model" },
      prompt: { hi: "इस प्रोडक्ट को एक मॉडल पर पहनाकर दिखाओ। ", hinglish: "Is product ko ek model par pehnakar dikhao. ", en: "Show this product worn by a model. " },
      photo: true,
      icon: "image",
    },
    {
      id: "seller_use_case",
      title: { hi: "लाइफ़स्टाइल फ़ोटो", hinglish: "Lifestyle photo", en: "Lifestyle photo" },
      hint: { hi: "प्रोडक्ट इस्तेमाल होते हुए दिखाएं", hinglish: "Product istemaal hote hue dikhayein", en: "Show the product in real use" },
      prompt: { hi: "इस प्रोडक्ट की लाइफ़स्टाइल फ़ोटो बनाओ। ", hinglish: "Is product ki lifestyle photo banao. ", en: "Create a lifestyle photo of this product. " },
      photo: true,
      icon: "image",
    },
    {
      id: "seller_meesho_seo",
      title: { hi: "Meesho SEO लिस्टिंग", hinglish: "Meesho SEO listing", en: "Meesho SEO listing" },
      hint: { hi: "Meesho के लिए खोजने लायक टाइटल और विवरण", hinglish: "Meesho ke liye searchable title aur vivran", en: "Searchable title and details for Meesho" },
      prompt: { hi: "मेरे प्रोडक्ट के लिए Meesho SEO लिस्टिंग बनाओ: टाइटल, कीवर्ड और विवरण। ", hinglish: "Mere product ke liye Meesho SEO listing banao: title, keywords aur vivran. ", en: "Create a Meesho SEO listing for my product: title, keywords and description. " },
      icon: "doc",
    },
  ],
  general: [
    {
      id: "gen_chat",
      title: { hi: "कोई भी सवाल", hinglish: "Koi bhi sawal", en: "Ask anything" },
      hint: { hi: "हिंदी या हिंग्लिश में पूछें", hinglish: "Hindi ya Hinglish mein poochhein", en: "Ask in Hindi, Hinglish or English" },
      prompt: { hi: "", hinglish: "", en: "" },
      icon: "chat",
    },
    {
      id: "gen_photo",
      title: { hi: "फ़ोटो से सवाल", hinglish: "Photo se sawal", en: "Ask about a photo" },
      hint: { hi: "तस्वीर भेजें और पूछें", hinglish: "Tasveer bhejein aur poochhein", en: "Send a picture and ask" },
      prompt: { hi: "इस फ़ोटो के बारे में बताओ: ", hinglish: "Is photo ke baare mein batao: ", en: "Tell me about this photo: " },
      icon: "image",
    },
    {
      id: "gen_translate",
      title: { hi: "अनुवाद", hinglish: "Anuvaad", en: "Translate" },
      hint: { hi: "किसी भी भाषा में बदलें", hinglish: "Kisi bhi bhasha mein badlein", en: "Convert to any language" },
      prompt: { hi: "इसका अनुवाद करो: ", hinglish: "Iska anuvaad karo: ", en: "Translate this: " },
      icon: "doc",
    },
    {
      id: "gen_message",
      title: { hi: "मैसेज लिखें", hinglish: "Message likhein", en: "Write a message" },
      hint: { hi: "सही शब्दों में संदेश", hinglish: "Sahi shabdon mein sandesh", en: "A message with the right words" },
      prompt: { hi: "इस बात पर एक अच्छा मैसेज लिखो: ", hinglish: "Is baat par ek achha message likho: ", en: "Write a good message about this: " },
      icon: "chat",
    },
  ],
  shop: [
    {
      id: "shop_board",
      title: { hi: "ऑफ़र पोस्टर", hinglish: "Offer poster", en: "Offer poster" },
      hint: { hi: "बोर्ड या पोस्टर का टेक्स्ट", hinglish: "Board ya poster ka text", en: "Text for a board or poster" },
      prompt: { hi: "मेरी दुकान के लिए ऑफ़र पोस्टर का टेक्स्ट बनाओ: ", hinglish: "Meri dukaan ke liye offer poster ka text banao: ", en: "Write offer poster text for my shop: " },
      icon: "image",
    },
    {
      id: "shop_bill",
      title: { hi: "WhatsApp पेमेंट रिमाइंडर", hinglish: "WhatsApp payment reminder", en: "WhatsApp payment reminder" },
      hint: { hi: "बकाया पेमेंट की याद दिलाने वाला मैसेज", hinglish: "Baaki payment ki yaad dilane wala message", en: "A polite message for pending payment" },
      prompt: { hi: "ग्राहक को WhatsApp पर बकाया पेमेंट की विनम्र याद दिलाने वाला मैसेज लिखो: ", hinglish: "Customer ko WhatsApp par baaki payment ki vinamra yaad dilane wala message likho: ", en: "Write a polite WhatsApp message reminding the customer of the pending payment: " },
      icon: "doc",
    },
    {
      id: "shop_reply",
      title: { hi: "ग्राहक को जवाब", hinglish: "Customer ko jawab", en: "Reply to customer" },
      hint: { hi: "शिकायत या पूछताछ का जवाब", hinglish: "Shikayat ya poochhtaach ka jawab", en: "Answer a complaint or question" },
      prompt: { hi: "ग्राहक को यह जवाब लिखो: ", hinglish: "Customer ko ye jawab likho: ", en: "Write this reply to the customer: " },
      icon: "chat",
    },
    {
      id: "shop_ledger",
      title: { hi: "हिसाब का सार", hinglish: "Hisaab ka saar", en: "Ledger summary" },
      hint: { hi: "आज की बिक्री का सारांश", hinglish: "Aaj ki bikri ka saraansh", en: "Summary of today's sales" },
      prompt: { hi: "आज की बिक्री का हिसाब सार में बताओ: ", hinglish: "Aaj ki bikri ka hisaab saar mein batao: ", en: "Summarise today's sales: " },
      icon: "chart",
    },
  ],
  creator: [
    {
      id: "cre_reel",
      title: { hi: "रील स्क्रिप्ट", hinglish: "Reel script", en: "Reel script" },
      hint: { hi: "छोटी वीडियो का प्लान", hinglish: "Chhoti video ka plan", en: "Plan for a short video" },
      prompt: { hi: "मेरी रील के लिए स्क्रिप्ट लिखो: ", hinglish: "Meri reel ke liye script likho: ", en: "Write a script for my reel: " },
      icon: "doc",
    },
    {
      id: "cre_caption",
      title: { hi: "कैप्शन और हैशटैग", hinglish: "Caption aur hashtag", en: "Caption and hashtags" },
      hint: { hi: "पोस्ट के लिए शब्द", hinglish: "Post ke liye shabd", en: "Words for your post" },
      prompt: { hi: "इस पोस्ट के लिए कैप्शन और हैशटैग दो: ", hinglish: "Is post ke liye caption aur hashtag do: ", en: "Give a caption and hashtags for this post: " },
      icon: "chat",
    },
    {
      id: "cre_thumb",
      title: { hi: "थंबनेल आइडिया", hinglish: "Thumbnail idea", en: "Thumbnail idea" },
      hint: { hi: "कवर के लिए विचार", hinglish: "Cover ke liye vichar", en: "Ideas for a cover" },
      prompt: { hi: "मेरे वीडियो के थंबनेल के लिए आइडिया दो: ", hinglish: "Mere video ke thumbnail ke liye idea do: ", en: "Give thumbnail ideas for my video: " },
      icon: "image",
    },
    {
      id: "cre_plan",
      title: { hi: "पोस्ट प्लान", hinglish: "Post plan", en: "Post plan" },
      hint: { hi: "हफ़्ते भर का कंटेंट", hinglish: "Hafte bhar ka content", en: "A week of content" },
      prompt: { hi: "अगले हफ़्ते के लिए पोस्ट का प्लान बनाओ: ", hinglish: "Agle hafte ke liye post ka plan banao: ", en: "Make a post plan for next week: " },
      icon: "chart",
    },
  ],
  study: [
    {
      id: "stu_photo",
      title: { hi: "फ़ोटो से सवाल हल करें", hinglish: "Photo se sawal hal karein", en: "Solve a question from photo" },
      hint: { hi: "किताब का सवाल हल करें", hinglish: "Kitaab ka sawal hal karein", en: "Solve a question from a book" },
      prompt: { hi: "इस सवाल को हल करके समझाओ। ", hinglish: "Is sawal ko hal karke samjhao. ", en: "Solve this question and explain. " },
      icon: "image",
    },
    {
      id: "stu_explain",
      title: { hi: "आसान समझाओ", hinglish: "Aasan samjhao", en: "Explain simply" },
      hint: { hi: "कठिन टॉपिक सरल भाषा में", hinglish: "Kathin topic saral bhasha mein", en: "A hard topic in simple words" },
      prompt: { hi: "यह टॉपिक आसान भाषा में समझाओ: ", hinglish: "Ye topic aasan bhasha mein samjhao: ", en: "Explain this topic in simple words: " },
      icon: "chat",
    },
    {
      id: "stu_notes",
      title: { hi: "नोट्स बनाओ", hinglish: "Notes banao", en: "Make notes" },
      hint: { hi: "पॉइंट्स में सार", hinglish: "Points mein saar", en: "Summary in points" },
      prompt: { hi: "इस पाठ के नोट्स बनाओ: ", hinglish: "Is paath ke notes banao: ", en: "Make notes for this lesson: " },
      icon: "doc",
    },
    {
      id: "stu_quiz",
      title: { hi: "क्विज़ बनाओ", hinglish: "Quiz banao", en: "Make a quiz" },
      hint: { hi: "अभ्यास के सवाल", hinglish: "Abhyaas ke sawal", en: "Practice questions" },
      prompt: { hi: "इस टॉपिक पर 5 सवाल बनाओ: ", hinglish: "Is topic par 5 sawal banao: ", en: "Make 5 questions on this topic: " },
      icon: "chart",
    },
  ],
  legal: [
    {
      id: "leg_notice",
      title: { hi: "शिकायत पत्र / एप्लीकेशन", hinglish: "Shikayat patra / application", en: "Complaint letter / application" },
      hint: { hi: "सही फ़ॉर्मेट में शिकायत या आवेदन", hinglish: "Sahi format mein shikayat ya aavedan", en: "A complaint or application in the right format" },
      prompt: { hi: "इस मामले के लिए शिकायत पत्र या एप्लीकेशन का ड्राफ़्ट बनाओ: ", hinglish: "Is mamle ke liye shikayat patra ya application ka draft banao: ", en: "Draft a complaint letter or application for this matter: " },
      icon: "doc",
    },
    {
      id: "leg_agreement",
      title: { hi: "समझौते का सार", hinglish: "Samjhauta ka saar", en: "Agreement summary" },
      hint: { hi: "कागज़ की मुख्य बातें", hinglish: "Kaagaz ki mukhya baatein", en: "Key points of the document" },
      prompt: { hi: "इस समझौते की मुख्य बातें बताओ: ", hinglish: "Is samjhaute ki mukhya baatein batao: ", en: "Tell me the key points of this agreement: " },
      icon: "doc",
    },
    {
      id: "leg_term",
      title: { hi: "कानूनी शब्द समझें", hinglish: "Kaanooni shabd samjhein", en: "Understand a legal term" },
      hint: { hi: "मुश्किल शब्दों का मतलब", hinglish: "Mushkil shabdon ka matlab", en: "Meaning of hard words" },
      prompt: { hi: "इस कानूनी शब्द का मतलब सरल भाषा में बताओ: ", hinglish: "Is kaanooni shabd ka matlab saral bhasha mein batao: ", en: "Explain this legal term in simple words: " },
      icon: "chat",
    },
    {
      id: "leg_checklist",
      title: { hi: "दस्तावेज़ चेकलिस्ट", hinglish: "Dastavez checklist", en: "Document checklist" },
      hint: { hi: "क्या-क्या चाहिए", hinglish: "Kya-kya chahiye", en: "What you need" },
      prompt: { hi: "इस काम के लिए कौन-कौन से दस्तावेज़ चाहिए: ", hinglish: "Is kaam ke liye kaun-kaun se dastavez chahiye: ", en: "Which documents are needed for this task: " },
      icon: "chart",
    },
  ],
  developer: [
    {
      id: "dev_bug",
      title: { hi: "बग का कारण ढूँढें", hinglish: "Bug ka kaaran dhoondhein", en: "Find the bug's cause" },
      hint: { hi: "error और लॉग से कारण", hinglish: "Error aur log se kaaran", en: "Cause from an error and logs" },
      prompt: { hi: "इस error और कोड से कारण ढूँढो और ठीक करने का तरीका बताओ: ", hinglish: "Is error aur code se kaaran dhoondho aur theek karne ka tareeka batao: ", en: "Find the cause of this error and code, and show how to fix it: " },
      icon: "chat",
    },
    {
      id: "dev_explain",
      title: { hi: "कोड समझाएँ", hinglish: "Code samjhayein", en: "Explain the code" },
      hint: { hi: "लाइन-दर-लाइन सरल भाषा में", hinglish: "Line-by-line saral bhasha mein", en: "Line by line in plain words" },
      prompt: { hi: "इस कोड को लाइन-दर-लाइन सरल भाषा में समझाओ: ", hinglish: "Is code ko line-by-line saral bhasha mein samjhao: ", en: "Explain this code line by line in simple words: " },
      icon: "doc",
    },
    {
      id: "dev_test",
      title: { hi: "टेस्ट केस लिखें", hinglish: "Test case likhein", en: "Write test cases" },
      hint: { hi: "किनारे के मामलों समेत", hinglish: "Kinaare ke mamlon samet", en: "Including edge cases" },
      prompt: { hi: "इस फ़ंक्शन के लिए टेस्ट केस लिखो, किनारे के मामलों समेत: ", hinglish: "Is function ke liye test case likho, kinaare ke mamlon samet: ", en: "Write test cases for this function, including edge cases: " },
      icon: "chart",
    },
    {
      id: "dev_security",
      title: { hi: "सुरक्षा जाँच", hinglish: "Suraksha jaanch", en: "Security check" },
      hint: { hi: "secret लीक या injection जैसी कमियाँ", hinglish: "Secret leak ya injection jaisi kamiyan", en: "Leaked secrets or injection flaws" },
      prompt: { hi: "इस कोड में सुरक्षा की कमियाँ जाँचो, जैसे secret लीक या injection: ", hinglish: "Is code mein suraksha ki kamiyan jaancho, jaise secret leak ya injection: ", en: "Check this code for security flaws such as leaked secrets or injection: " },
      icon: "chart",
    },
  ],
  research: [
    {
      id: "res_summary",
      title: { hi: "पेपर का सार", hinglish: "Paper ka saar", en: "Paper summary" },
      hint: { hi: "तरीका, नतीजे और सीमाएँ", hinglish: "Tareeka, nateeje aur seemaayein", en: "Method, results and limits" },
      prompt: { hi: "इस रिसर्च पेपर के मुख्य तरीके, नतीजे और सीमाएँ बताओ: ", hinglish: "Is research paper ke mukhya tareeke, nateeje aur seemaayein batao: ", en: "Give the main methods, results and limits of this research paper: " },
      icon: "doc",
    },
    {
      id: "res_sources",
      title: { hi: "स्रोत जाँचें", hinglish: "Srot jaanchein", en: "Check sources" },
      hint: { hi: "भरोसेमंद स्रोत और कच्ची बातें", hinglish: "Bharosemand srot aur kachi baatein", en: "Reliable sources and unsure points" },
      prompt: { hi: "इस दावे के लिए भरोसेमंद स्रोत बताओ, और साफ़ बताओ कि कौन-सी बात पक्की नहीं है: ", hinglish: "Is daave ke liye bharosemand srot batao, aur saaf batao ki kaun si baat pakki nahi hai: ", en: "Name reliable sources for this claim, and say clearly which parts are not certain: " },
      icon: "chat",
    },
    {
      id: "res_stats",
      title: { hi: "आँकड़े समझें", hinglish: "Aankde samjhein", en: "Understand the numbers" },
      hint: { hi: "टेबल का मतलब और गलत पढ़त से बचाव", hinglish: "Table ka matlab aur galat padhat se bachav", en: "What a table means and common misreads" },
      prompt: { hi: "इस आँकड़े या टेबल का मतलब सरल भाषा में समझाओ, और बताओ क्या गलत पढ़ा जा सकता है: ", hinglish: "Is aankde ya table ka matlab saral bhasha mein samjhao, aur batao kya galat padha ja sakta hai: ", en: "Explain what this number or table means in simple words, and what could be misread: " },
      icon: "chart",
    },
    {
      id: "res_survey",
      title: { hi: "सर्वे के सवाल", hinglish: "Survey ke sawal", en: "Survey questions" },
      hint: { hi: "कम पक्षपात वाले सवाल", hinglish: "Kam pakshpaat wale sawal", en: "Questions with less bias" },
      prompt: { hi: "इस विषय पर छोटे सर्वे के सवाल बनाओ, जिनमें पक्षपात कम हो: ", hinglish: "Is vishay par chhote survey ke sawal banao, jinmein pakshpaat kam ho: ", en: "Write short survey questions on this topic with minimal bias: " },
      icon: "doc",
    },
  ],
};
