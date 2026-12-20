// Sthamly AI web: home screen ki categories aur har category ke 4 tool cards.
// Har shabd teeno bhashaon mein: hi (Hindi), hinglish (Roman Hindi), en (English).
// Ye sirf list hai. Credit ki ginti worker karta hai, yahan kuch nahi.

import type { SupportedLanguage } from "./languages";

type Localized = Record<SupportedLanguage, string>;

export type HomeCategoryId = "voice" | "seller" | "general" | "shop" | "creator" | "farmer" | "study" | "tutor" | "legal" | "govt" | "developer" | "research" | "writer" | "financial";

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
  // Ye card chat ki jagah is app-path par le jaata hai (jaise plugins wale tool).
  route?: string;
}

export const HOME_CATEGORIES: HomeCategory[] = [
  { id: "voice", label: { hi: "बोलकर", en: "Voice" } },
  { id: "seller", label: { hi: "बिज़नेस", en: "Business" } },
  { id: "general", label: { hi: "सामान्य", en: "General" } },
  { id: "shop", label: { hi: "बिज़नेस", en: "Business" } },
  { id: "creator", label: { hi: "क्रिएटर", en: "Creator" } },
  { id: "study", label: { hi: "स्टूडेंट", en: "Student" } },
  { id: "tutor", label: { hi: "कॉलेज ट्यूटर", en: "College tutor" } },
  { id: "legal", label: { hi: "कानूनी", en: "Legal" } },
  { id: "financial", label: { hi: "वित्त", en: "Financial" } },
  { id: "farmer", label: { hi: "किसान", en: "Farmer" } },
  { id: "govt", label: { hi: "सरकारी काम", en: "Government" } },
  { id: "developer", label: { hi: "डेवलपर", en: "Developer" } },
  { id: "research", label: { hi: "रिसर्चर", en: "Researcher" } },
  { id: "writer", label: { hi: "राइटर", en: "Writer" } },
];

export const HOME_TOOLS: Record<HomeCategoryId, HomeTool[]> = {
  financial: [],
  voice: [],
  seller: [
    {
      id: "seller_optimizer",
      title: { hi: "बजट और स्टॉक प्लानर", en: "Budget and stock planner" },
      hint: { hi: "कम पूंजी में ज़्यादा फ़ायदा, बजट में सबसे अच्छा चुनाव", en: "More profit from less capital" },
      prompt: { hi: "बजट और स्टॉक प्लानर चाहिए। फ़ॉर्म भेजो।", en: "I need the budget and stock planner. Send me a form." },
      icon: "chart",
    },
    {
      id: "seller_ecom_listing",
      title: { hi: "ई-कॉमर्स लिस्टिंग", en: "E-commerce listing" },
      hint: { hi: "Meesho, Amazon, Flipkart आदि के लिए टाइटल और विवरण", en: "Title and details for Meesho, Amazon, Flipkart and more" },
      prompt: { hi: "मेरे प्रोडक्ट के लिए ऑनलाइन लिस्टिंग बनाओ, जो Meesho, Amazon, Flipkart या किसी भी ई-कॉमर्स प्लेटफ़ॉर्म पर चले। नियम: 1) टाइटल छोटा और साफ़ हो, लगभग 60 अक्षर तक, जिसमें प्रोडक्ट का नाम, मुख्य खूबी और रंग या साइज़ आए। 2) 6–8 खोजे जाने वाले कीवर्ड, कॉमा से अलग। 3) विवरण में 4–5 छोटे बिंदुओं में खूबियाँ। कोई इमोजी, झूठा दावा या बढ़ा-चढ़ाकर लिखा वाक्य नहीं। ", en: "Create an online listing for my product that works on Meesho, Amazon, Flipkart or any e-commerce platform. Rules: 1) a short, clear title, around 60 characters, with the product name, main feature, and colour or size. 2) 6–8 searchable keywords, comma separated. 3) description as 4–5 short bullet points of features. No emojis, no false or exaggerated claims. " },
      icon: "doc",
    },
    {
      id: "shop_studio",
      title: { hi: "प्रोडक्ट स्टूडियो फ़ोटो", en: "Product studio photo" },
      hint: { hi: "साफ़ सफ़ेद बैकग्राउंड पर प्रोडक्ट", en: "Product on a clean white background" },
      prompt: { hi: "मेरे प्रोडक्ट की साफ़ स्टूडियो तस्वीर बनाओ, सफ़ेद बैकग्राउंड पर, प्रोडक्ट: ", en: "Make a clean studio product photo on a plain white background, product: " },
      icon: "image",
    },
    {
      id: "shop_offer_poster",
      title: { hi: "सेल / ऑफ़र पोस्टर", en: "Sale / offer poster" },
      hint: { hi: "WhatsApp और सोशल मीडिया के लिए", en: "For WhatsApp and social media" },
      prompt: { hi: "सेल या ऑफ़र का पोस्टर बनाओ, ऑफ़र की जानकारी: ", en: "Make a sale or offer poster, offer details: " },
      icon: "image",
    },
  ],
  general: [
    {
      id: "gen_chat",
      title: { hi: "कोई भी सवाल", en: "Ask anything" },
      hint: { hi: "हिंदी या हिंग्लिश में पूछें", en: "Ask in Hindi, Hinglish or English" },
      prompt: { hi: "", en: "" },
      icon: "chat",
    },
    {
      id: "gen_photo",
      title: { hi: "फ़ोटो से सवाल", en: "Ask about a photo" },
      hint: { hi: "तस्वीर भेजें और पूछें", en: "Send a picture and ask" },
      prompt: { hi: "इस फ़ोटो के बारे में बताओ: ", en: "Tell me about this photo: " },
      icon: "image",
    },
    {
      id: "gen_status_card",
      title: { hi: "स्टेटस कार्ड बनाएँ", en: "Make a status card" },
      hint: { hi: "सुप्रभात, ख़बर या शुभकामना का सुंदर कार्ड", en: "A nice card for greetings or news" },
      prompt: { hi: "इस विषय पर एक सुंदर हिंदी स्टेटस कार्ड बनाओ: ", en: "Make a nice Hindi status card on this topic: " },
      icon: "image",
    },
    {
      id: "gen_translate",
      title: { hi: "अनुवाद", en: "Translate" },
      hint: { hi: "किसी भी भाषा में बदलें", en: "Convert to any language" },
      prompt: { hi: "इसका अनुवाद करो: ", en: "Translate this: " },
      icon: "doc",
    },
    {
      id: "gen_message",
      title: { hi: "मैसेज लिखें", en: "Write a message" },
      hint: { hi: "सही शब्दों में संदेश", en: "A message with the right words" },
      prompt: { hi: "इस बात पर एक अच्छा मैसेज लिखो: ", en: "Write a good message about this: " },
      icon: "chat",
    },
  ],
  shop: [
    {
      id: "shop_board",
      title: { hi: "ऑफ़र पोस्टर", en: "Offer poster" },
      hint: { hi: "बोर्ड या पोस्टर का टेक्स्ट", en: "Text for a board or poster" },
      prompt: { hi: "मेरी दुकान के लिए ऑफ़र पोस्टर का टेक्स्ट बनाओ: ", en: "Write offer poster text for my shop: " },
      icon: "image",
    },
    {
      id: "shop_bill",
      title: { hi: "WhatsApp पेमेंट रिमाइंडर", en: "WhatsApp payment reminder" },
      hint: { hi: "बकाया पेमेंट की याद दिलाने वाला मैसेज", en: "A polite message for pending payment" },
      prompt: { hi: "ग्राहक को WhatsApp पर बकाया पेमेंट की विनम्र याद दिलाने वाला मैसेज लिखो: ", en: "Write a polite WhatsApp message reminding the customer of the pending payment: " },
      icon: "doc",
    },
    {
      id: "shop_reply",
      title: { hi: "ग्राहक को जवाब", en: "Reply to customer" },
      hint: { hi: "शिकायत या पूछताछ का जवाब", en: "Answer a complaint or question" },
      prompt: { hi: "ग्राहक को यह जवाब लिखो: ", en: "Write this reply to the customer: " },
      icon: "chat",
    },
    {
      id: "shop_ledger",
      title: { hi: "हिसाब का सार", en: "Sales summary" },
      hint: { hi: "बिक्री की लिस्ट डालें, सार बनेगा", en: "Paste your sales list, get a summary" },
      prompt: { hi: "नीचे दी बिक्री की लिस्ट का सार बनाओ: कुल बिक्री, सबसे ज़्यादा बिकने वाला सामान और कम बिकने वाला सामान: ", en: "Summarize the sales list below: total sales, best-selling and slowest items: " },
      icon: "chart",
    },
  ],
  creator: [
    {
      id: "cre_reel",
      title: { hi: "रील स्क्रिप्ट", en: "Reel script" },
      hint: { hi: "छोटी वीडियो का प्लान", en: "Plan for a short video" },
      prompt: { hi: "मेरी रील के लिए स्क्रिप्ट लिखो: ", en: "Write a script for my reel: " },
      icon: "doc",
    },
    {
      id: "cre_caption",
      title: { hi: "कैप्शन और हैशटैग", en: "Caption and hashtags" },
      hint: { hi: "पोस्ट के लिए शब्द", en: "Words for your post" },
      prompt: { hi: "इस पोस्ट के लिए कैप्शन और हैशटैग दो: ", en: "Give a caption and hashtags for this post: " },
      icon: "chat",
    },
    {
      id: "cre_thumb",
      title: { hi: "थंबनेल आइडिया", en: "Thumbnail idea" },
      hint: { hi: "कवर के लिए विचार", en: "Ideas for a cover" },
      prompt: { hi: "मेरे वीडियो के थंबनेल के लिए आइडिया दो: ", en: "Give thumbnail ideas for my video: " },
      icon: "image",
    },
    {
      id: "cre_plan",
      title: { hi: "पोस्ट प्लान", en: "Post plan" },
      hint: { hi: "हफ़्ते भर का कंटेंट", en: "A week of content" },
      prompt: { hi: "अगले हफ़्ते के लिए पोस्ट का प्लान बनाओ: ", en: "Make a post plan for next week: " },
      icon: "chart",
    },
    {
      id: "cre_yt_thumb_visual",
      title: { hi: "YouTube थंबनेल तस्वीर", en: "YouTube thumbnail image" },
      hint: { hi: "बड़े अक्षर, चमकदार रंग, क्लिक करने लायक", en: "Bold text, bright colours, click-worthy" },
      prompt: { hi: "YouTube वीडियो का थंबनेल तस्वीर बनाओ, विषय: ", en: "Make a YouTube thumbnail image, topic: " },
      icon: "image",
    },
    {
      id: "cre_reel_cover",
      title: { hi: "Reel / Shorts कवर", en: "Reel / Shorts cover" },
      hint: { hi: "9:16 कवर तस्वीर", en: "9:16 cover image" },
      prompt: { hi: "Reel या Shorts का 9:16 कवर तस्वीर बनाओ, विषय: ", en: "Make a 9:16 reel or shorts cover image, topic: " },
      icon: "image",
    },
  ],
  tutor: [
    {
      id: "tut_concept",
      title: { hi: "कॉन्सेप्ट स्टेप-बाय-स्टेप", en: "Concept, step by step" },
      hint: { hi: "एक कॉन्सेप्ट, एक मिलता-जुलता उदाहरण, फिर आपकी बारी", en: "One concept, one similar example, then your turn" },
      prompt: {
        hi: "यह कॉन्सेप्ट मुझे स्टेप-बाय-स्टेप समझाओ, एक मिलता-जुलता उदाहरण दो, और फिर अगला स्टेप मुझसे करवाओ। विषय: ",
        en: "Explain this concept to me step by step, give one similar worked example, then have me do the next step. Topic: ",
      },
      icon: "chart",
    },
    {
      id: "tut_practice",
      title: { hi: "प्रैक्टिस सवाल (बिना जवाब)", en: "Practice questions (no answers)" },
      hint: { hi: "5 सवाल, जवाब आप खुद दें, मैं जाँचूँगा", en: "5 questions, you answer, I check" },
      prompt: {
        hi: "इस टॉपिक पर 5 प्रैक्टिस सवाल पूछो, जवाब मत बताना। मेरे जवाब आने पर उन्हें जाँचो और गलती का कारण समझाओ। टॉपिक: ",
        en: "Ask me 5 practice questions on this topic, do not give the answers. When I reply, check them and explain any mistake. Topic: ",
      },
      icon: "chart",
    },
  ],
  study: [
    {
      id: "stu_night",
      title: { hi: "परीक्षा से एक रात पहले", en: "Night before the exam" },
      hint: { hi: "10 मुख्य बातें, 5 संभावित सवाल, याद रखने की ट्रिक", en: "10 key points, 5 likely questions, memory tricks" },
      prompt: {
        hi: "कल मेरी परीक्षा है। इस टॉपिक की तुरंत तैयारी कराओ: (1) 10 सबसे ज़रूरी बातें, एक-एक लाइन में, (2) 5 ऐसे सवाल जो परीक्षा में आ सकते हैं, जवाब के साथ, (3) याद रखने की एक आसान ट्रिक या फ़ॉर्मूला, (4) आख़िर में 2 मिनट का रिवीज़न। टॉपिक और कक्षा: ",
        en: "My exam is tomorrow. Prepare me fast on this topic: (1) the 10 most important points, one line each, (2) 5 likely exam questions with answers, (3) one easy memory trick or formula, (4) a 2-minute final revision. Topic and class: ",
      },
      icon: "chart",
    },
    {
      id: "stu_summary",
      title: { hi: "अध्याय का सारांश", en: "Chapter summary" },
      hint: { hi: "पाठ चिपकाइए, छोटे नोट्स पाइए", en: "Paste a chapter, get short notes" },
      prompt: {
        hi: "नीचे के अध्याय के छोटे नोट्स बनाओ: मुख्य शब्द मोटे अक्षरों में, हर हिस्से के नीचे 3 बिंदु, और आख़िर में 5 पंक्तियों का सार। अध्याय: ",
        en: "Make short notes from the chapter below: key terms in bold, 3 points under each part, and a 5-line summary at the end. Chapter: ",
      },
      icon: "doc",
    },
    {
      id: "stu_timetable",
      title: { hi: "पढ़ाई का टाइम-टेबल", en: "Study timetable" },
      hint: { hi: "परीक्षा तक का दिन-दर-दिन प्लान", en: "A day-by-day plan up to the exam" },
      prompt: {
        hi: "मेरा परीक्षा तक का दिन-दर-दिन पढ़ाई का टाइम-टेबल बनाओ। कठिन विषय सुबह, रिवीज़न शाम को, हर 2 घंटे बाद 15 मिनट का ब्रेक, और हफ़्ते में एक दिन हल्का। विषय, परीक्षा की तारीख और रोज़ के घंटे: ",
        en: "Make a day-by-day study timetable up to my exam. Hard subjects in the morning, revision in the evening, a 15-minute break every 2 hours, one light day a week. Subjects, exam date and daily hours: ",
      },
      icon: "chart",
    },
    {
      id: "stu_explain",
      title: { hi: "आसान समझाओ", en: "Explain simply" },
      hint: { hi: "कठिन टॉपिक, रोज़ की मिसाल के साथ", en: "A hard topic, with an everyday example" },
      prompt: {
        hi: "यह टॉपिक इतना आसान समझाओ जैसे किसी दोस्त को समझा रहे हो: पहले एक लाइन में मतलब, फिर रोज़ की ज़िंदगी की एक मिसाल, फिर 3 बिंदुओं में मुख्य बात। टॉपिक: ",
        en: "Explain this topic like you are telling a friend: one line on what it means, then an everyday example, then 3 key points. Topic: ",
      },
      icon: "chat",
    },
    {
      id: "stu_doubt",
      title: { hi: "शंका का समाधान", en: "Doubt solving" },
      hint: { hi: "सवाल लिखिए, हल कदम-दर-कदम पाइए", en: "Write a question, get a step-by-step solution" },
      prompt: {
        hi: "मेरे इस सवाल का हल कदम-दर-कदम करो। हर कदम के साथ बताओ कि वह क्यों किया, और आख़िर में जवाब को एक बार जाँचकर दिखाओ। सवाल: ",
        en: "Solve my question step by step. Say why you do each step, and at the end verify the answer once. Question: ",
      },
      icon: "chat",
    },
    {
      id: "stu_photo",
      title: { hi: "सवाल के संकेत", en: "Hints for a question" },
      hint: { hi: "पहले संकेत, फिर हल", en: "Hints first, then the solution" },
      prompt: {
        hi: "इस सवाल के लिए पहले सिर्फ़ संकेत दो, पूरा हल नहीं। मैं कहूँ तभी पूरा हल दिखाना: ",
        en: "Give only hints for this question, not the full solution. Show the full solution only when I ask: ",
      },
      icon: "image",
      photo: true,
    },
    {
      id: "stu_check",
      title: { hi: "मेरा हल जाँचो", en: "Check my answer" },
      hint: { hi: "गलती कहाँ है, बताओ", en: "Show where I went wrong" },
      prompt: {
        hi: "मेरा हल नीचे है। पहले साफ़ बताओ कि सही है या नहीं, फिर गलती कहाँ हुई, क्यों हुई और सही तरीका क्या है। आख़िर में इसी तरह का एक नया सवाल अभ्यास के लिए दो: ",
        en: "My answer is below. First say clearly if it is right or wrong, then where and why I went wrong and the correct method. End with one similar practice question: ",
      },
      icon: "chat",
      photo: true,
    },
    {
      id: "stu_quiz",
      title: { hi: "क्विज़ बनाओ", en: "Make a quiz" },
      hint: { hi: "5 सवाल, पहले मैं जवाब दूँ", en: "5 questions, I answer first" },
      prompt: {
        hi: "इस टॉपिक पर 5 सवाल पूछो, एक-एक करके। मैं जवाब दूँ, तब बताओ कि सही है या नहीं और सही जवाब समझाओ। सबसे आख़िर में मेरा स्कोर बताओ। टॉपिक: ",
        en: "Ask me 5 questions on this topic, one at a time. After each of my answers, say if it is right and explain. Give my score at the end. Topic: ",
      },
      icon: "chart",
    },
    {
      id: "stu_essay",
      title: { hi: "निबंध का ढाँचा", en: "Essay outline" },
      hint: { hi: "भूमिका से निष्कर्ष तक", en: "From introduction to conclusion" },
      prompt: {
        hi: "इस विषय पर निबंध का ढाँचा बनाओ: भूमिका, 3 मुख्य बिंदु (हर एक के साथ एक उदाहरण), और निष्कर्ष। फिर भूमिका के 4 वाक्य पूरे लिखकर दिखाओ। विषय: ",
        en: "Make an essay outline on this topic: introduction, 3 main points (each with an example), and conclusion. Then write the full 4-sentence introduction. Topic: ",
      },
      icon: "doc",
    },
    {
      id: "stu_diagram",
      title: { hi: "साइंस डायग्राम / माइंड मैप", en: "Science diagram / mind map" },
      hint: { hi: "विषय का साफ़ चित्र और लेबल", en: "Labeled picture of the topic" },
      prompt: { hi: "इस विषय का साइंस डायग्राम तस्वीर बनाओ, लेबल के साथ: ", en: "Make a labeled science diagram image of this topic: " },
      icon: "image",
    },
  ],
  legal: [
    {
      id: "leg_complaint",
      title: { hi: "शिकायत पत्र", en: "Complaint letter" },
      hint: { hi: "सरकारी दफ़्तर को शिकायत लिखें", en: "Write a complaint to a government office" },
      prompt: { hi: "", en: "" },
      icon: "doc",
    },
    {
      id: "leg_rti",
      title: { hi: "RTI आवेदन", en: "RTI application" },
      hint: { hi: "सूचना माँगने का आवेदन", en: "An application to seek information" },
      prompt: { hi: "", en: "" },
      icon: "doc",
    },
    {
      id: "leg_rent_agree",
      title: { hi: "किराया एग्रीमेंट", en: "Rent agreement" },
      hint: { hi: "किराए के समझौते का ढाँचा", en: "A rent agreement outline" },
      prompt: { hi: "", en: "" },
      icon: "doc",
    },
    {
      id: "leg_notice",
      title: { hi: "शिकायत पत्र / एप्लीकेशन", en: "Complaint letter / application" },
      hint: { hi: "सही फ़ॉर्मेट में शिकायत या आवेदन", en: "A complaint or application in the right format" },
      prompt: { hi: "इस मामले के लिए शिकायत पत्र या एप्लीकेशन का ड्राफ़्ट बनाओ: ", en: "Draft a complaint letter or application for this matter: " },
      icon: "doc",
    },
    {
      id: "leg_agreement",
      title: { hi: "समझौते का सार", en: "Agreement summary" },
      hint: { hi: "कागज़ की मुख्य बातें", en: "Key points of the document" },
      prompt: { hi: "इस समझौते की मुख्य बातें बताओ: ", en: "Tell me the key points of this agreement: " },
      icon: "doc",
    },
    {
      id: "leg_term",
      title: { hi: "कानूनी शब्द समझें", en: "Understand a legal term" },
      hint: { hi: "मुश्किल शब्दों का मतलब", en: "Meaning of hard words" },
      prompt: { hi: "इस कानूनी शब्द का मतलब सरल भाषा में बताओ: ", en: "Explain this legal term in simple words: " },
      icon: "chat",
    },
    {
      id: "leg_where",
      title: { hi: "कहाँ शिकायत करें", en: "Where to complain" },
      hint: { hi: "सही विभाग या फ़ोरम", en: "The right office or forum" },
      prompt: { hi: "इस मामले में शिकायत किस विभाग, फ़ोरम या अधिकारी के पास करनी चाहिए, और पहले क्या कदम उठाएँ? शांत रहकर सरल भाषा में बताओ: ", en: "For this matter, which office, forum or authority should I complain to, and what steps come first? Explain calmly in simple words: " },
      icon: "doc",
    },
  ],
  farmer: [
    {
      id: "farmer_mandi",
      title: { hi: "मंडी भाव", en: "Mandi rates" },
      hint: { hi: "फ़सल का भाव किस मंडी में", en: "Crop rate in your mandi" },
      prompt: { hi: "मेरी फ़सल का मंडी भाव समझाओ। फ़सल: , मंडी या ज़िला: । नियम: मेरे पास लाइव भाव नहीं है। भाव अपने मन से मत लिखो। आज का भाव Agmarknet (agmarknet.gov.in) पर जाँचने को कहो, और बताओ कि भाव किस तारीख का देखना है।", en: "Explain the mandi rate for my crop. Crop: , mandi or district: . Rules: I do not have live rates. Do not make up any price. Tell me to check today's rate on Agmarknet (agmarknet.gov.in) and which date's rate to look for." },
      icon: "chart",
    },
    {
      id: "farmer_weather",
      title: { hi: "मौसम और खेत का काम", en: "Weather and field work" },
      hint: { hi: "इस हफ़्ते खेत में क्या करें", en: "What to do in the field this week" },
      prompt: { hi: "मेरे इलाके के लिए इस हफ़्ते खेत का काम बताओ। ज़िला: , फ़सल: । नियम: मेरे पास लाइव मौसम का डेटा नहीं है। बारिश या तापमान का अनुमान मत लिखो। मौसम के लिए IMD या भरोसेमंद मौसम ऐप देखने को कहो। खेत के छोटे और सुरक्षित कदम बताओ।", en: "Tell me this week's field work for my area. District: , crop: . Rules: I do not have live weather data. Do not guess rain or temperature. Tell me to check IMD or a reliable weather app. Give small, safe field steps." },
      icon: "chat",
    },
    {
      id: "farmer_disease_photo",
      title: { hi: "फ़सल की बीमारी (फ़ोटो)", en: "Crop disease (photo)" },
      hint: { hi: "पत्ते या फ़सल की फ़ोटो भेजें", en: "Send a photo of the leaves or crop" },
      prompt: { hi: "इस फ़सल की फ़ोटो देखकर संभावित बीमारी या कीट बताओ, लक्षण समझाओ, और सरल सलाह दो। नियम: पक्की पहचान के लिए नज़दीकी कृषि विज्ञान केंद्र (KVK) से पूछने को कहो। दवा की मात्रा या नाम पक्का न हो तो मत लिखो।", en: "Look at this crop photo and tell the likely disease or pest, explain the symptoms, and give simple advice. Rules: for a confirmed diagnosis, tell me to ask the nearest Krishi Vigyan Kendra (KVK). Do not write a dosage or product name unless you are sure." },
      photo: true,
      icon: "doc",
    },
    {
      id: "farmer_scheme",
      title: { hi: "किसान योजना", en: "Farmer schemes" },
      hint: { hi: "राज्य के हिसाब से योजनाएँ", en: "Schemes for your state" },
      prompt: { hi: "मेरे लिए किसान योजनाएँ बताओ। राज्य: । नियम: पात्रता और राशि आधिकारिक सरकारी वेबसाइट (.gov.in) से जाँचने को कहो। कोई ID, बैंक या OTP मत माँगो।", en: "Suggest farmer schemes for me. State: . Rules: tell me to confirm eligibility and amounts on the official government website (.gov.in). Never ask for any ID, bank details or OTP." },
      icon: "chat",
    },
  ],
  govt: [
    {
      id: "govt_scheme_find",
      title: { hi: "मेरे लिए योजना", en: "Find a scheme" },
      hint: { hi: "उम्र, राज्य, काम के हिसाब से योजनाएँ", en: "Schemes that fit your age, state and work" },
      prompt: { hi: "मेरे लिए सरकारी योजनाएँ बताओ। मेरी उम्र: , राज्य: ", en: "Suggest government schemes for me. My age: , state: " },
      icon: "chat",
    },
    {
      id: "govt_form_help",
      title: { hi: "फ़ॉर्म भरने में मदद", en: "Help filling a form" },
      hint: { hi: "फ़ोटो भेजें, हर खाने का मतलब समझें", en: "Send a photo, understand each field" },
      prompt: { hi: "इस सरकारी फ़ॉर्म में हर खाने का मतलब सरल भाषा में समझाओ, और बताओ कि कौन सी जानकारी और दस्तावेज़ चाहिए। नियम: किसी खाने की भरी जानकारी मत बनाओ; भरने का सही तरीका बताओ। मेरा Aadhaar, PAN, बैंक खाता नंबर या OTP मत लिखो या माँगो। जो बात फ़ॉर्म में साफ़ न हो, उस पर 'फ़ॉर्म के निर्देश या आधिकारिक वेबसाइट जाँचें' लिखो: ", en: "Explain each field of this government form in simple words, and say which information and documents are needed. Rules: do not invent values for any field; explain how to fill it correctly. Never write or ask for my Aadhaar, PAN, bank account number or OTP. Where the form is unclear, write 'check the form instructions or the official website': " },
      photo: true,
      icon: "doc",
    },
    {
      id: "govt_docs_checklist",
      title: { hi: "ज़रूरी दस्तावेज़ों की सूची", en: "Documents checklist" },
      hint: { hi: "किस काम के लिए कौन से कागज़", en: "Which papers for which task" },
      prompt: { hi: "इस सरकारी काम के लिए ज़रूरी दस्तावेज़ों की सूची बनाओ: मूल और फ़ोटोकॉपी अलग-अलग बताओ, और बताओ कि कौन से कागज़ किस ऑफ़िस में चलते हैं। नियम: दस्तावेज़ों की सूची आधिकारिक वेबसाइट पर जाँचने को कहो, क्योंकि ये राज्य और नियम के हिसाब से बदलते हैं। काम है: ", en: "Make a checklist of documents needed for this government task: separate originals and photocopies, and say which papers go to which office. Rules: tell me to confirm the list on the official website, since it varies by state and rule. Task: " },
      icon: "doc",
    },
    {
      id: "govt_grievance",
      title: { hi: "शिकायत कहाँ करें", en: "Where to complain" },
      hint: { hi: "सही पोर्टल, सही विभाग और कदम", en: "The right portal, office and steps" },
      prompt: { hi: "मेरे सरकारी काम में देरी या दिक्कत है। शांत रहकर बताओ: किस विभाग या पोर्टल पर शिकायत करें (जैसे CPGRAMS या राज्य की शिकायत वेबसाइट), शिकायत का सरल ड्राफ़्ट लिखो, और पहले कौन से कदम उठाएँ। नियम: पोर्टल का नाम और लिंक आधिकारिक सरकारी स्रोत से जाँचने को कहो। मेरी समस्या: ", en: "I have a delay or problem with a government task. Calmly tell me: which department or portal to complain to (such as CPGRAMS or the state grievance website), write a simple draft complaint, and which steps come first. Rules: tell me to confirm the portal name and link from an official government source. My problem: " },
      icon: "doc",
    },
  ],
  writer: [
    {
      id: "wr_post",
      icon: "chat",
      title: { hi: "पोस्ट या कैप्शन लिखें", en: "Write a post or caption" },
      hint: { hi: "सोशल मीडिया के लिए छोटा और असरदार", en: "Short and strong for social media" },
      prompt: { hi: "इस विषय पर एक छोटा, असरदार पोस्ट और तीन कैप्शन लिखो। भाषा सरल हो और अंत में एक कॉल-टू-एक्शन हो।", en: "Write a short, strong post and three captions on this topic. Keep the language simple and end with a call to action." },
    },
    {
      id: "wr_blog",
      icon: "doc",
      title: { hi: "ब्लॉग या लेख का ढाँचा", en: "Blog or article outline" },
      hint: { hi: "शीर्षक, हिस्से और पहला पैराग्राफ़", en: "Title, sections and first paragraph" },
      prompt: { hi: "इस विषय पर ब्लॉग का शीर्षक, मुख्य हिस्से (H2) और पहला पैराग्राफ़ लिखो। SEO के लिए मुख्य कीवर्ड शामिल करो।", en: "Write a blog title, main sections (H2) and the first paragraph on this topic. Include the main keyword for SEO." },
    },
    {
      id: "wr_email",
      icon: "doc",
      title: { hi: "ईमेल या संदेश का ड्राफ़्ट", en: "Email or message draft" },
      hint: { hi: "विनम्र और साफ़ भाषा में", en: "Polite and clear language" },
      prompt: { hi: "इस स्थिति के लिए एक विनम्र ईमेल का ड्राफ़्ट लिखो, जिसमें विषय-पंक्ति भी हो।", en: "Write a polite email draft for this situation, including a subject line." },
    },
    {
      id: "wr_tone",
      icon: "chat",
      title: { hi: "लिखा हुआ सुधारें", en: "Improve my writing" },
      hint: { hi: "भाषा, व्याकरण और लहजा बदलें", en: "Fix language, grammar and tone" },
      prompt: { hi: "नीचे दिए लेख का व्याकरण सुधारो, हिंदी और अंग्रेज़ी को साफ़ करो, और लहजा विनम्र/प्रोफ़ेशनल बनाओ। बदलाव की सूची भी दो।", en: "Fix the grammar of the text below, make it clear, set the tone to polite and professional, and list the changes." },
    },
  ],
  developer: [
    {
      id: "dev_bug",
      title: { hi: "बग का कारण ढूँढें", en: "Find the bug's cause" },
      hint: { hi: "error और लॉग से कारण", en: "Cause from an error and logs" },
      prompt: { hi: "इस error और कोड से कारण ढूँढो और ठीक करने का तरीका बताओ। जवाब में ये लिखो: (1) गलती कब होती है: हर इनपुट पर, या सिर्फ़ किसी खास इनपुट (जैसे खाली) पर; (2) असली कारण एक वाक्य में; (3) सुधरा कोड; (4) किनारे के मामले, और उन पर लौटाए मान का फ़ायदा-नुकसान (जैसे 0 या null)। 'NaN', 'Infinity' जैसे शब्द तभी लिखो जब कोड में सच में बनते हों। कोई अंदाज़ा हो तो उसे अंदाज़ा कहो: ", en: "Find the cause of this error and code, and show how to fix it. Your answer must cover: (1) when the bug happens: on every input, or only on a specific one (such as empty); (2) the real cause in one sentence; (3) the fixed code; (4) edge cases, and the trade-off of the value returned there (such as 0 or null). Use words like NaN or Infinity only when the code really produces them. If you are guessing, say so: " },
      icon: "chat",
    },
    {
      id: "dev_map",
      title: { hi: "प्रोजेक्ट का नक्शा", en: "Project map" },
      hint: { hi: "फ़ाइल-लिस्ट से कौन किस पर निर्भर है", en: "Which files depend on which" },
      prompt: { hi: "नीचे दी फ़ाइलों की लिस्ट और कोड से बताओ कि कौन सी फ़ाइल किस पर निर्भर है, और कौन सा बदलाव बाकी कोड तोड़ सकता है: ", en: "From this file list and code, show which file depends on which, and which change could break other code: " },
      icon: "doc",
    },
    {
      id: "dev_test",
      title: { hi: "टेस्ट केस लिखें", en: "Write test cases" },
      hint: { hi: "किनारे के मामलों समेत", en: "Including edge cases" },
      prompt: { hi: "इस फ़ंक्शन के लिए टेस्ट केस लिखो, किनारे के मामलों समेत: ", en: "Write test cases for this function, including edge cases: " },
      icon: "chart",
    },
    {
      id: "dev_review",
      title: { hi: "कोड रिव्यू", en: "Code review" },
      hint: { hi: "bugs, खराब नाम और logic की कमियाँ", en: "Bugs, naming and logic issues" },
      prompt: { hi: "इस कोड का रिव्यू करो: bugs, खराब नाम और logic की कमियाँ बताओ, हर सुझाव का कारण भी लिखो। (API key या पासवर्ड हटाकर भेजें): ", en: "Review this code: point out bugs, poor naming and logic issues, with a reason for each suggestion. (Remove API keys and passwords first): " },
      icon: "chat",
    },
  ],
  research: [
    {
      id: "res_summary",
      title: { hi: "पेपर का सार", en: "Paper summary" },
      hint: { hi: "तरीका, नतीजे और सीमाएँ", en: "Method, results and limits" },
      prompt: { hi: "इस रिसर्च पेपर के मुख्य तरीके, नतीजे और सीमाएँ बताओ: ", en: "Give the main methods, results and limits of this research paper: " },
      icon: "doc",
    },
    {
      id: "res_sources",
      title: { hi: "स्रोत जाँचें और सूची", en: "Check sources and list" },
      hint: { hi: "सिर्फ़ पक्के स्रोत, बाकी 'verify करें'", en: "Only certain sources, rest marked 'verify'" },
      prompt: { hi: "इस दावे के लिए सिर्फ़ वही स्रोत बताओ जो तुम्हें पक्के तौर पर पता हैं। जिसका नाम, साल या लिंक पक्का न हो, उसे नाम बनाकर नहीं, बल्कि 'verify करें' लिखो: ", en: "For this claim, list only sources you are certain exist. If a name, year or link is not certain, do not invent it; write 'verify' instead: " },
      icon: "chat",
    },
    {
      id: "res_stats",
      title: { hi: "आँकड़े समझें", en: "Understand the numbers" },
      hint: { hi: "टेबल का मतलब और गलत पढ़त से बचाव", en: "What a table means and common misreads" },
      prompt: { hi: "इस आँकड़े या टेबल का मतलब सरल भाषा में समझाओ, और बताओ क्या गलत पढ़ा जा सकता है: ", en: "Explain what this number or table means in simple words, and what could be misread: " },
      icon: "chart",
    },
    {
      id: "res_local",
      title: { hi: "हिंदी रिपोर्ट का सार", en: "Hindi report summary" },
      hint: { hi: "सरकारी या स्थानीय रिपोर्ट, सरल भाषा में", en: "Government or local report, in simple words" },
      prompt: { hi: "इस हिंदी रिपोर्ट के मुख्य आँकड़े, निष्कर्ष और सीमाएँ सरल भाषा में बताओ। जो बात रिपोर्ट में साफ़ न हो, उसे अनुमान बताकर लिखो: ", en: "Summarize the key figures, findings and limits of this Hindi report in simple words. Mark anything unclear in the report as an assumption: " },
      icon: "doc",
    },
  ],
};
