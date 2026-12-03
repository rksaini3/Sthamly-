// Sthamly AI web: home screen ki categories aur har category ke 4 tool cards.
// Har shabd teeno bhashaon mein: hi (Hindi), hinglish (Roman Hindi), en (English).
// Ye sirf list hai. Credit ki ginti worker karta hai, yahan kuch nahi.

import type { SupportedLanguage } from "./languages";

type Localized = Record<SupportedLanguage, string>;

export type HomeCategoryId = "voice" | "seller" | "general" | "shop" | "creator" | "farmer" | "study" | "legal" | "govt" | "developer" | "research" | "science" | "technology" | "business";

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
  { id: "science", label: { hi: "विज्ञान", hinglish: "Vigyan", en: "Science" } },
  { id: "technology", label: { hi: "टेक्नोलॉजी", hinglish: "Technology", en: "Technology" } },
  { id: "business", label: { hi: "बिज़नेस", hinglish: "Business", en: "Business" } },
  { id: "farmer", label: { hi: "किसान", hinglish: "Kisan", en: "Farmer" } },
  { id: "govt", label: { hi: "सरकारी काम", hinglish: "Sarkari kaam", en: "Government" } },
  { id: "developer", label: { hi: "डेवलपर", hinglish: "Developer", en: "Developer" } },
  { id: "research", label: { hi: "रिसर्चर", hinglish: "Researcher", en: "Researcher" } },
];

export const HOME_TOOLS: Record<HomeCategoryId, HomeTool[]> = {
  science: [
    {
      id: "sci_explain",
      title: { hi: "विषय आसान समझाएँ", hinglish: "Vishay aasan samjhayein", en: "Explain a topic" },
      hint: { hi: "कोई वैज्ञानिक बात सरल भाषा में", hinglish: "Koi vaigyanik baat saral bhasha mein", en: "A science idea in simple words" },
      prompt: { hi: "", hinglish: "", en: "" },
      icon: "chat",
    },
    {
      id: "sci_experiment",
      title: { hi: "घर पर प्रयोग", hinglish: "Ghar par prayog", en: "Home experiment" },
      hint: { hi: "सुरक्षित और सरल प्रयोग", hinglish: "Surakshit aur saral prayog", en: "A safe, simple experiment" },
      prompt: { hi: "", hinglish: "", en: "" },
      icon: "chat",
    },
    {
      id: "sci_compare",
      title: { hi: "तुलना टेबल", hinglish: "Tulna table", en: "Comparison table" },
      hint: { hi: "दो चीज़ों का फ़र्क", hinglish: "Do cheezon ka farq", en: "Difference between two things" },
      prompt: { hi: "", hinglish: "", en: "" },
      icon: "chart",
    },
    {
      id: "sci_facts",
      title: { hi: "रोचक तथ्य", hinglish: "Rochak tathya", en: "Fun facts" },
      hint: { hi: "विज्ञान के रोचक तथ्य", hinglish: "Vigyan ke rochak tathya", en: "Interesting science facts" },
      prompt: { hi: "", hinglish: "", en: "" },
      icon: "chat",
    },
  ],
  technology: [
    {
      id: "tech_explain",
      title: { hi: "तकनीक आसान करें", hinglish: "Takneek aasan karein", en: "Simplify tech" },
      hint: { hi: "AI या कोई तकनीक समझें", hinglish: "AI ya koi takneek samjhein", en: "Understand AI or any tech" },
      prompt: { hi: "", hinglish: "", en: "" },
      icon: "chat",
    },
    {
      id: "tech_phone",
      title: { hi: "फ़ोन की मदद", hinglish: "Phone ki madad", en: "Phone help" },
      hint: { hi: "फ़ोन की सेटिंग के कदम", hinglish: "Phone ki setting ke kadam", en: "Steps for phone settings" },
      prompt: { hi: "", hinglish: "", en: "" },
      icon: "doc",
    },
    {
      id: "tech_scam",
      title: { hi: "धोखे से बचाव", hinglish: "Dhokhe se bachav", en: "Scam safety" },
      hint: { hi: "ऑनलाइन धोखे की जाँच", hinglish: "Online dhokhe ki jaanch", en: "Check for online scams" },
      prompt: { hi: "", hinglish: "", en: "" },
      icon: "chat",
    },
    {
      id: "tech_compare",
      title: { hi: "गैजेट की तुलना", hinglish: "Gadget ki tulna", en: "Gadget compare" },
      hint: { hi: "दो फ़ोन या लैपटॉप की तुलना", hinglish: "Do phone ya laptop ki tulna", en: "Compare two phones or laptops" },
      prompt: { hi: "", hinglish: "", en: "" },
      icon: "chart",
    },
  ],
  business: [
    {
      id: "biz_plan",
      title: { hi: "छोटे काम का प्लान", hinglish: "Chhote kaam ka plan", en: "Small business plan" },
      hint: { hi: "नए काम की सरल योजना", hinglish: "Naye kaam ki saral yojana", en: "A simple plan for a new business" },
      prompt: { hi: "", hinglish: "", en: "" },
      icon: "doc",
    },
    {
      id: "biz_pricing",
      title: { hi: "दाम और मुनाफ़ा", hinglish: "Daam aur munafa", en: "Price and profit" },
      hint: { hi: "लागत से सही दाम निकालें", hinglish: "Laagat se sahi daam nikalein", en: "Work out a fair price from cost" },
      prompt: { hi: "मेरे प्रोडक्ट का सही दाम और मुनाफ़ा निकालने में मदद करो। लागत: , बेचने का तरीका: । नियम: बाज़ार का भाव अपने मन से मत लिखो। हिसाब दिखाकर बताओ।", hinglish: "Mere product ka sahi daam aur munafa nikalne mein madad karo. Laagat: , bechne ka tareeka: . Niyam: bazaar ka bhav apne man se mat likho. Hisaab dikhakar batao.", en: "Help me work out the right price and profit for my product. Cost: , how I sell it: . Rules: do not make up market prices. Show the calculation step by step." },
      icon: "chart",
    },
    {
      id: "biz_gst",
      title: { hi: "GST और बिल", hinglish: "GST aur bill", en: "GST and bills" },
      hint: { hi: "बिल और GST की आसान बात", hinglish: "Bill aur GST ki aasan baat", en: "Simple points on bills and GST" },
      prompt: { hi: "", hinglish: "", en: "" },
      icon: "chat",
    },
    {
      id: "biz_proposal",
      title: { hi: "ग्राहक को प्रस्ताव", hinglish: "Customer ko prastaav", en: "Proposal for a client" },
      hint: { hi: "ग्राहक या पार्टनर के लिए छोटा प्रस्ताव", hinglish: "Customer ya partner ke liye chhota prastaav", en: "A short proposal for a client or partner" },
      prompt: { hi: "इस काम के लिए ग्राहक को एक छोटा और साफ़ प्रस्ताव लिखो: ", hinglish: "Is kaam ke liye customer ko ek chhota aur saaf prastaav likho: ", en: "Write a short, clear proposal to the client for this work: " },
      icon: "doc",
    },
  ],
  voice: [],
  seller: [
    {
      id: "seller_ecom_listing",
      title: { hi: "ई-कॉमर्स लिस्टिंग", hinglish: "E-commerce listing", en: "E-commerce listing" },
      hint: { hi: "Meesho, Amazon, Flipkart आदि के लिए टाइटल और विवरण", hinglish: "Meesho, Amazon, Flipkart etc. ke liye title aur vivran", en: "Title and details for Meesho, Amazon, Flipkart and more" },
      prompt: { hi: "मेरे प्रोडक्ट के लिए ऑनलाइन लिस्टिंग बनाओ, जो Meesho, Amazon, Flipkart या किसी भी ई-कॉमर्स प्लेटफ़ॉर्म पर चले। नियम: 1) टाइटल छोटा और साफ़ हो, लगभग 60 अक्षर तक, जिसमें प्रोडक्ट का नाम, मुख्य खूबी और रंग या साइज़ आए। 2) 6–8 खोजे जाने वाले कीवर्ड, कॉमा से अलग। 3) विवरण में 4–5 छोटे बिंदुओं में खूबियाँ। कोई इमोजी, झूठा दावा या बढ़ा-चढ़ाकर लिखा वाक्य नहीं। ", hinglish: "Mere product ke liye online listing banao, jo Meesho, Amazon, Flipkart ya kisi bhi e-commerce platform par chale. Niyam: 1) title chhota aur saaf ho, lagbhag 60 akshar tak, jisme product ka naam, mukhya khoobi aur rang ya size aaye. 2) 6–8 khojne layak keywords, comma se alag. 3) vivran mein 4–5 chhote bindu mein khoobiyan. Koi emoji, jhoota daava ya badha-chadha kar likha vaakya nahi. ", en: "Create an online listing for my product that works on Meesho, Amazon, Flipkart or any e-commerce platform. Rules: 1) a short, clear title, around 60 characters, with the product name, main feature, and colour or size. 2) 6–8 searchable keywords, comma separated. 3) description as 4–5 short bullet points of features. No emojis, no false or exaggerated claims. " },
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
      title: { hi: "हिसाब का सार", hinglish: "Hisaab ka saar", en: "Sales summary" },
      hint: { hi: "बिक्री की लिस्ट डालें, सार बनेगा", hinglish: "Bikri ki list daalein, saar banega", en: "Paste your sales list, get a summary" },
      prompt: { hi: "नीचे दी बिक्री की लिस्ट का सार बनाओ: कुल बिक्री, सबसे ज़्यादा बिकने वाला सामान और कम बिकने वाला सामान: ", hinglish: "Neeche di bikri ki list ka saar banao: kul bikri, sabse zyada bikne wala saman aur kam bikne wala saman: ", en: "Summarize the sales list below: total sales, best-selling and slowest items: " },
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
      id: "stu_summary",
      title: { hi: "अध्याय का सारांश", hinglish: "Adhyay ka saransh", en: "Chapter summary" },
      hint: { hi: "किसी अध्याय को छोटे नोट्स में", hinglish: "Kisi adhyay ko chhote notes mein", en: "Turn a chapter into short notes" },
      prompt: { hi: "", hinglish: "", en: "" },
      icon: "doc",
    },
    {
      id: "stu_timetable",
      title: { hi: "पढ़ाई का टाइम-टेबल", hinglish: "Padhai ka time-table", en: "Study timetable" },
      hint: { hi: "परीक्षा के लिए हफ़्ते का प्लान", hinglish: "Pariksha ke liye hafte ka plan", en: "A weekly plan for exams" },
      prompt: { hi: "", hinglish: "", en: "" },
      icon: "chart",
    },
    {
      id: "stu_essay",
      title: { hi: "निबंध का ढाँचा", hinglish: "Nibandh ka dhancha", en: "Essay outline" },
      hint: { hi: "विषय पर निबंध की रूपरेखा", hinglish: "Vishay par nibandh ki roopreikha", en: "An outline for an essay" },
      prompt: { hi: "", hinglish: "", en: "" },
      icon: "doc",
    },
    {
      id: "stu_doubt",
      title: { hi: "शंका का समाधान", hinglish: "Shanka ka samadhan", en: "Doubt solving" },
      hint: { hi: "कोई सवाल आसान भाषा में हल करें", hinglish: "Koi sawal aasan bhasha mein hal karein", en: "Solve any question step by step" },
      prompt: { hi: "", hinglish: "", en: "" },
      icon: "chat",
    },
    {
      id: "stu_photo",
      title: { hi: "सवाल के संकेत", hinglish: "Sawal ke sanket", en: "Hints for a question" },
      hint: { hi: "पहले संकेत, फिर हल", hinglish: "Pehle sanket, phir hal", en: "Hints first, then the solution" },
      prompt: { hi: "इस सवाल के लिए पहले सिर्फ़ संकेत दो। फिर अगर मैं माँगूँ तो पूरा हल समझाओ: ", hinglish: "Is sawal ke liye pehle sirf sanket do. Phir agar main maangun to poora hal samjhao: ", en: "For this question, give only hints first. Explain the full solution only when I ask: " },
      icon: "image",
      photo: true,
    },
    {
      id: "stu_explain",
      title: { hi: "आसान समझाओ", hinglish: "Aasan samjhao", en: "Explain simply" },
      hint: { hi: "कठिन टॉपिक सरल भाषा में", hinglish: "Kathin topic saral bhasha mein", en: "A hard topic in simple words" },
      prompt: { hi: "यह टॉपिक आसान भाषा में समझाओ: ", hinglish: "Ye topic aasan bhasha mein samjhao: ", en: "Explain this topic in simple words: " },
      icon: "chat",
    },
    {
      id: "stu_check",
      title: { hi: "मेरा हल जाँचो", hinglish: "Mera hal jaancho", en: "Check my answer" },
      hint: { hi: "गलती कहाँ है, बताओ", hinglish: "Galti kahan hai, batao", en: "Show where I went wrong" },
      prompt: { hi: "मेरा हल नीचे है। पहले बताओ कि सही है या नहीं, फिर गलती कहाँ है और उसे कैसे सुधारूँ: ", hinglish: "Mera hal neeche hai. Pehle batao ki sahi hai ya nahi, phir galti kahan hai aur use kaise sudharun: ", en: "My answer is below. First say if it is right, then where I went wrong and how to fix it: " },
      icon: "chat",
      photo: true,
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
      id: "leg_complaint",
      title: { hi: "शिकायत पत्र", hinglish: "Shikayat patra", en: "Complaint letter" },
      hint: { hi: "सरकारी दफ़्तर को शिकायत लिखें", hinglish: "Sarkari daftar ko shikayat likhein", en: "Write a complaint to a government office" },
      prompt: { hi: "", hinglish: "", en: "" },
      icon: "doc",
    },
    {
      id: "leg_rti",
      title: { hi: "RTI आवेदन", hinglish: "RTI aavedan", en: "RTI application" },
      hint: { hi: "सूचना माँगने का आवेदन", hinglish: "Soochna maangne ka aavedan", en: "An application to seek information" },
      prompt: { hi: "", hinglish: "", en: "" },
      icon: "doc",
    },
    {
      id: "leg_rent_agree",
      title: { hi: "किराया एग्रीमेंट", hinglish: "Kiraya agreement", en: "Rent agreement" },
      hint: { hi: "किराए के समझौते का ढाँचा", hinglish: "Kiraye ke samjhauté ka dhancha", en: "A rent agreement outline" },
      prompt: { hi: "", hinglish: "", en: "" },
      icon: "doc",
    },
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
      id: "leg_where",
      title: { hi: "कहाँ शिकायत करें", hinglish: "Kahan shikayat karein", en: "Where to complain" },
      hint: { hi: "सही विभाग या फ़ोरम", hinglish: "Sahi vibhag ya forum", en: "The right office or forum" },
      prompt: { hi: "इस मामले में शिकायत किस विभाग, फ़ोरम या अधिकारी के पास करनी चाहिए, और पहले क्या कदम उठाएँ? शांत रहकर सरल भाषा में बताओ: ", hinglish: "Is mamle mein shikayat kis vibhag, forum ya adhikari ke paas karni chahiye, aur pehle kya kadam uthayein? Shaant rehkar saral bhasha mein batao: ", en: "For this matter, which office, forum or authority should I complain to, and what steps come first? Explain calmly in simple words: " },
      icon: "doc",
    },
  ],
  farmer: [
    {
      id: "farmer_mandi",
      title: { hi: "मंडी भाव", hinglish: "Mandi bhav", en: "Mandi rates" },
      hint: { hi: "फ़सल का भाव किस मंडी में", hinglish: "Fasal ka bhav kis mandi mein", en: "Crop rate in your mandi" },
      prompt: { hi: "मेरी फ़सल का मंडी भाव समझाओ। फ़सल: , मंडी या ज़िला: । नियम: मेरे पास लाइव भाव नहीं है। भाव अपने मन से मत लिखो। आज का भाव Agmarknet (agmarknet.gov.in) पर जाँचने को कहो, और बताओ कि भाव किस तारीख का देखना है।", hinglish: "Meri fasal ka mandi bhav samjhao. Fasal: , mandi ya zila: . Niyam: mere paas live bhav nahi hai. Bhav apne man se mat likho. Aaj ka bhav Agmarknet (agmarknet.gov.in) par jaanchne ko kaho, aur batao ki kis tareekh ka bhav dekhna hai.", en: "Explain the mandi rate for my crop. Crop: , mandi or district: . Rules: I do not have live rates. Do not make up any price. Tell me to check today's rate on Agmarknet (agmarknet.gov.in) and which date's rate to look for." },
      icon: "chart",
    },
    {
      id: "farmer_weather",
      title: { hi: "मौसम और खेत का काम", hinglish: "Mausam aur khet ka kaam", en: "Weather and field work" },
      hint: { hi: "इस हफ़्ते खेत में क्या करें", hinglish: "Is hafte khet mein kya karein", en: "What to do in the field this week" },
      prompt: { hi: "मेरे इलाके के लिए इस हफ़्ते खेत का काम बताओ। ज़िला: , फ़सल: । नियम: मेरे पास लाइव मौसम का डेटा नहीं है। बारिश या तापमान का अनुमान मत लिखो। मौसम के लिए IMD या भरोसेमंद मौसम ऐप देखने को कहो। खेत के छोटे और सुरक्षित कदम बताओ।", hinglish: "Mere ilaake ke liye is hafte khet ka kaam batao. Zila: , fasal: . Niyam: mere paas live mausam ka data nahi hai. Barish ya taapmaan ka andaza mat likho. Mausam ke liye IMD ya bharosemand mausam app dekhne ko kaho. Khet ke chhote aur surakshit kadam batao.", en: "Tell me this week's field work for my area. District: , crop: . Rules: I do not have live weather data. Do not guess rain or temperature. Tell me to check IMD or a reliable weather app. Give small, safe field steps." },
      icon: "chat",
    },
    {
      id: "farmer_disease_photo",
      title: { hi: "फ़सल की बीमारी (फ़ोटो)", hinglish: "Fasal ki bimari (photo)", en: "Crop disease (photo)" },
      hint: { hi: "पत्ते या फ़सल की फ़ोटो भेजें", hinglish: "Patte ya fasal ki photo bhejein", en: "Send a photo of the leaves or crop" },
      prompt: { hi: "इस फ़सल की फ़ोटो देखकर संभावित बीमारी या कीट बताओ, लक्षण समझाओ, और सरल सलाह दो। नियम: पक्की पहचान के लिए नज़दीकी कृषि विज्ञान केंद्र (KVK) से पूछने को कहो। दवा की मात्रा या नाम पक्का न हो तो मत लिखो।", hinglish: "Is fasal ki photo dekhkar sambhavit bimari ya keet batao, lakshan samjhao, aur saral salah do. Niyam: pakki pehchaan ke liye nazdeeki Krishi Vigyan Kendra (KVK) se poochhne ko kaho. Dawa ki matra ya naam pakka na ho to mat likho.", en: "Look at this crop photo and tell the likely disease or pest, explain the symptoms, and give simple advice. Rules: for a confirmed diagnosis, tell me to ask the nearest Krishi Vigyan Kendra (KVK). Do not write a dosage or product name unless you are sure." },
      photo: true,
      icon: "doc",
    },
    {
      id: "farmer_scheme",
      title: { hi: "किसान योजना", hinglish: "Kisan yojana", en: "Farmer schemes" },
      hint: { hi: "राज्य के हिसाब से योजनाएँ", hinglish: "Rajya ke hisaab se yojanaayein", en: "Schemes for your state" },
      prompt: { hi: "मेरे लिए किसान योजनाएँ बताओ। राज्य: । नियम: पात्रता और राशि आधिकारिक सरकारी वेबसाइट (.gov.in) से जाँचने को कहो। कोई ID, बैंक या OTP मत माँगो।", hinglish: "Mere liye kisan yojanaayein batao. Rajya: . Niyam: paatrata aur rashi aadhikarik sarkari website (.gov.in) se jaanchne ko kaho. Koi ID, bank ya OTP mat maango.", en: "Suggest farmer schemes for me. State: . Rules: tell me to confirm eligibility and amounts on the official government website (.gov.in). Never ask for any ID, bank details or OTP." },
      icon: "chat",
    },
  ],
  govt: [
    {
      id: "govt_scheme_find",
      title: { hi: "मेरे लिए योजना", hinglish: "Mere liye yojana", en: "Find a scheme" },
      hint: { hi: "उम्र, राज्य, काम के हिसाब से योजनाएँ", hinglish: "Umar, rajya, kaam ke hisaab se yojanaayein", en: "Schemes that fit your age, state and work" },
      prompt: { hi: "मेरे लिए सरकारी योजनाएँ बताओ। मेरी उम्र: , राज्य: ", hinglish: "Mere liye sarkari yojanaayein batao. Meri umar: , rajya: ", en: "Suggest government schemes for me. My age: , state: " },
      icon: "chat",
    },
    {
      id: "govt_form_help",
      title: { hi: "फ़ॉर्म भरने में मदद", hinglish: "Form bharne mein madad", en: "Help filling a form" },
      hint: { hi: "फ़ोटो भेजें, हर खाने का मतलब समझें", hinglish: "Photo bhejein, har khane ka matlab samjhein", en: "Send a photo, understand each field" },
      prompt: { hi: "इस सरकारी फ़ॉर्म में हर खाने का मतलब सरल भाषा में समझाओ, और बताओ कि कौन सी जानकारी और दस्तावेज़ चाहिए। नियम: किसी खाने की भरी जानकारी मत बनाओ; भरने का सही तरीका बताओ। मेरा Aadhaar, PAN, बैंक खाता नंबर या OTP मत लिखो या माँगो। जो बात फ़ॉर्म में साफ़ न हो, उस पर 'फ़ॉर्म के निर्देश या आधिकारिक वेबसाइट जाँचें' लिखो: ", hinglish: "Is sarkari form mein har khane ka matlab saral bhasha mein samjhao, aur batao ki kaun si jaankari aur dastavez chahiye. Niyam: kisi khane ki bhari hui jaankari mat banao; bharne ka sahi tareeka batao. Mera Aadhaar, PAN, bank khata number ya OTP mat likho ya maango. Jo baat form mein saaf na ho, uspar 'form ke nirdesh ya aadhikarik website jaanchen' likho: ", en: "Explain each field of this government form in simple words, and say which information and documents are needed. Rules: do not invent values for any field; explain how to fill it correctly. Never write or ask for my Aadhaar, PAN, bank account number or OTP. Where the form is unclear, write 'check the form instructions or the official website': " },
      photo: true,
      icon: "doc",
    },
    {
      id: "govt_docs_checklist",
      title: { hi: "ज़रूरी दस्तावेज़ों की सूची", hinglish: "Zaroori dastavezon ki soochi", en: "Documents checklist" },
      hint: { hi: "किस काम के लिए कौन से कागज़", hinglish: "Kis kaam ke liye kaun se kaagaz", en: "Which papers for which task" },
      prompt: { hi: "इस सरकारी काम के लिए ज़रूरी दस्तावेज़ों की सूची बनाओ: मूल और फ़ोटोकॉपी अलग-अलग बताओ, और बताओ कि कौन से कागज़ किस ऑफ़िस में चलते हैं। नियम: दस्तावेज़ों की सूची आधिकारिक वेबसाइट पर जाँचने को कहो, क्योंकि ये राज्य और नियम के हिसाब से बदलते हैं। काम है: ", hinglish: "Is sarkari kaam ke liye zaroori dastavezon ki soochi banao: mool aur photocopy alag batao, aur batao ki kaun se kaagaz kis office mein chalte hain. Niyam: dastavez ki soochi aadhikarik website par jaanchne ko kaho, kyonki ye rajya aur niyam ke hisaab se badalte hain. Kaam hai: ", en: "Make a checklist of documents needed for this government task: separate originals and photocopies, and say which papers go to which office. Rules: tell me to confirm the list on the official website, since it varies by state and rule. Task: " },
      icon: "doc",
    },
    {
      id: "govt_grievance",
      title: { hi: "शिकायत कहाँ करें", hinglish: "Shikayat kahan karein", en: "Where to complain" },
      hint: { hi: "सही पोर्टल, सही विभाग और कदम", hinglish: "Sahi portal, sahi vibhag aur kadam", en: "The right portal, office and steps" },
      prompt: { hi: "मेरे सरकारी काम में देरी या दिक्कत है। शांत रहकर बताओ: किस विभाग या पोर्टल पर शिकायत करें (जैसे CPGRAMS या राज्य की शिकायत वेबसाइट), शिकायत का सरल ड्राफ़्ट लिखो, और पहले कौन से कदम उठाएँ। नियम: पोर्टल का नाम और लिंक आधिकारिक सरकारी स्रोत से जाँचने को कहो। मेरी समस्या: ", hinglish: "Mere sarkari kaam mein deri ya dikkat hai. Shaant rehkar batao: kis vibhag ya portal par shikayat karein (jaise CPGRAMS ya rajya ki shikayat website), shikayat ka saral draft likho, aur pehle kaun se kadam uthayein. Niyam: portal ka naam aur link aadhikarik sarkari srot se jaanchne ko kaho. Meri samasya: ", en: "I have a delay or problem with a government task. Calmly tell me: which department or portal to complain to (such as CPGRAMS or the state grievance website), write a simple draft complaint, and which steps come first. Rules: tell me to confirm the portal name and link from an official government source. My problem: " },
      icon: "doc",
    },
  ],
  developer: [
    {
      id: "dev_bug",
      title: { hi: "बग का कारण ढूँढें", hinglish: "Bug ka kaaran dhoondhein", en: "Find the bug's cause" },
      hint: { hi: "error और लॉग से कारण", hinglish: "Error aur log se kaaran", en: "Cause from an error and logs" },
      prompt: { hi: "इस error और कोड से कारण ढूँढो और ठीक करने का तरीका बताओ। जवाब में ये लिखो: (1) गलती कब होती है: हर इनपुट पर, या सिर्फ़ किसी खास इनपुट (जैसे खाली) पर; (2) असली कारण एक वाक्य में; (3) सुधरा कोड; (4) किनारे के मामले, और उन पर लौटाए मान का फ़ायदा-नुकसान (जैसे 0 या null)। 'NaN', 'Infinity' जैसे शब्द तभी लिखो जब कोड में सच में बनते हों। कोई अंदाज़ा हो तो उसे अंदाज़ा कहो: ", hinglish: "Is error aur code se kaaran dhoondho aur theek karne ka tareeka batao. Jawab mein ye likho: (1) galti kab hoti hai: har input par, ya sirf kisi khaas input (jaise khaali) par; (2) asli kaaran ek vaakya mein; (3) sudhra code; (4) kinaare ke mamle, aur un par lautaaye maan ka fayda-nuksaan (jaise 0 ya null). 'NaN', 'Infinity' jaise shabd tabhi likho jab code mein sach mein bante hon. Koi andaaza ho to use andaaza kaho: ", en: "Find the cause of this error and code, and show how to fix it. Your answer must cover: (1) when the bug happens: on every input, or only on a specific one (such as empty); (2) the real cause in one sentence; (3) the fixed code; (4) edge cases, and the trade-off of the value returned there (such as 0 or null). Use words like NaN or Infinity only when the code really produces them. If you are guessing, say so: " },
      icon: "chat",
    },
    {
      id: "dev_map",
      title: { hi: "प्रोजेक्ट का नक्शा", hinglish: "Project ka naksha", en: "Project map" },
      hint: { hi: "फ़ाइल-लिस्ट से कौन किस पर निर्भर है", hinglish: "File-list se kaun kis par nirbhar hai", en: "Which files depend on which" },
      prompt: { hi: "नीचे दी फ़ाइलों की लिस्ट और कोड से बताओ कि कौन सी फ़ाइल किस पर निर्भर है, और कौन सा बदलाव बाकी कोड तोड़ सकता है: ", hinglish: "Neeche di files ki list aur code se batao ki kaun si file kis par nirbhar hai, aur kaun sa badlaav baaki code tod sakta hai: ", en: "From this file list and code, show which file depends on which, and which change could break other code: " },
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
      id: "dev_review",
      title: { hi: "कोड रिव्यू", hinglish: "Code review", en: "Code review" },
      hint: { hi: "bugs, खराब नाम और logic की कमियाँ", hinglish: "Bugs, kharab naam aur logic ki kamiyan", en: "Bugs, naming and logic issues" },
      prompt: { hi: "इस कोड का रिव्यू करो: bugs, खराब नाम और logic की कमियाँ बताओ, हर सुझाव का कारण भी लिखो। (API key या पासवर्ड हटाकर भेजें): ", hinglish: "Is code ka review karo: bugs, kharab naam aur logic ki kamiyan batao, har suzav ka kaaran bhi likho. (API key ya password hata kar bhejein): ", en: "Review this code: point out bugs, poor naming and logic issues, with a reason for each suggestion. (Remove API keys and passwords first): " },
      icon: "chat",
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
      title: { hi: "स्रोत जाँचें और सूची", hinglish: "Srot jaanchein aur soochi", en: "Check sources and list" },
      hint: { hi: "सिर्फ़ पक्के स्रोत, बाकी 'verify करें'", hinglish: "Sirf pakke srot, baaki 'verify karein'", en: "Only certain sources, rest marked 'verify'" },
      prompt: { hi: "इस दावे के लिए सिर्फ़ वही स्रोत बताओ जो तुम्हें पक्के तौर पर पता हैं। जिसका नाम, साल या लिंक पक्का न हो, उसे नाम बनाकर नहीं, बल्कि 'verify करें' लिखो: ", hinglish: "Is daave ke liye sirf wahi srot batao jo tumhe pakke taur par pata hain. Jiska naam, saal ya link pakka na ho, use naam banaakar nahi, balki 'verify karein' likho: ", en: "For this claim, list only sources you are certain exist. If a name, year or link is not certain, do not invent it; write 'verify' instead: " },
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
      id: "res_local",
      title: { hi: "हिंदी रिपोर्ट का सार", hinglish: "Hindi report ka saar", en: "Hindi report summary" },
      hint: { hi: "सरकारी या स्थानीय रिपोर्ट, सरल भाषा में", hinglish: "Sarkari ya sthaniya report, saral bhasha mein", en: "Government or local report, in simple words" },
      prompt: { hi: "इस हिंदी रिपोर्ट के मुख्य आँकड़े, निष्कर्ष और सीमाएँ सरल भाषा में बताओ। जो बात रिपोर्ट में साफ़ न हो, उसे अनुमान बताकर लिखो: ", hinglish: "Is Hindi report ke mukhya aankde, nishkarsh aur seemaayein saral bhasha mein batao. Jo baat report mein saaf na ho, use anumaan bataakar likho: ", en: "Summarize the key figures, findings and limits of this Hindi report in simple words. Mark anything unclear in the report as an assumption: " },
      icon: "doc",
    },
  ],
};
