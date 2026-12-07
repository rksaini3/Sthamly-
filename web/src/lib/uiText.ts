// Sthamly AI web: UI ke shabd teeno bhashaon mein. Naya shabd jodein to teeno jagah bharein.
// Abhi main screen (header, tabs, cards, composer) yahan se chalte hain. Baaki screens agle kadam mein.

import type { SupportedLanguage } from "./languages";

const UI = {
  newChat: { hi: "नई बातचीत", hinglish: "Nayi baatcheet", en: "New chat" },
  menuOpen: { hi: "मेन्यू खोलें", hinglish: "Menu kholein", en: "Open menu" },
  upgrade: { hi: "Upgrade", hinglish: "Upgrade", en: "Upgrade" },
  booster: { hi: "+ Booster", hinglish: "+ Booster", en: "+ Booster" },
  composerPlaceholder: { hi: "अपना सवाल लिखें…", hinglish: "Apna sawal likhein…", en: "Type your question…" },
  qrSoon: { hi: "QR जल्द आ रहा है", hinglish: "QR jald aa raha hai", en: "QR coming soon" },
  creditsLeft: { hi: "बचे क्रेडिट", hinglish: "Bache credits", en: "Credits left" },
  creditsLeftShort: { hi: "बचे", hinglish: "Bache", en: "Left" },
  creditsUsed: { hi: "खर्च", hinglish: "Kharch", en: "Used" },
  planFree: { hi: "फ्री प्लान", hinglish: "Free plan", en: "Free plan" },
  planBasic: { hi: "बेसिक प्लान", hinglish: "Basic plan", en: "Basic plan" },
  planPro: { hi: "प्रो प्लान", hinglish: "Pro plan", en: "Pro plan" },
  planSuper: { hi: "सुपर प्लान", hinglish: "Super plan", en: "Super plan" },
  planLoading: { hi: "प्लान", hinglish: "Plan", en: "Plan" },
  toolsAria: { hi: "टूल", hinglish: "Tools", en: "Tools" },
  categoriesAria: { hi: "श्रेणियाँ", hinglish: "Shreniyaan", en: "Categories" },
  // ---- Sidebar ----
  pinnedGroup: { hi: "पिन की गई", hinglish: "Pinned", en: "Pinned" },
  groupToday: { hi: "आज", hinglish: "Aaj", en: "Today" },
  groupWeek: { hi: "पिछले 7 दिन", hinglish: "Pichle 7 din", en: "Last 7 days" },
  groupMonth: { hi: "पिछले 30 दिन", hinglish: "Pichle 30 din", en: "Last 30 days" },
  groupOlder: { hi: "पहले", hinglish: "Pehle", en: "Earlier" },
  pinOn: { hi: "पिन हटाएँ", hinglish: "Pin hatayein", en: "Unpin" },
  pinOff: { hi: "पिन करें", hinglish: "Pin karein", en: "Pin" },
  deleteChat: { hi: "हटाएँ", hinglish: "Hatayein", en: "Delete" },
  deleteChatAria: { hi: "बातचीत हटाएँ", hinglish: "Baatcheet hatayein", en: "Delete chat" },
  sidebarAria: { hi: "साइड बार", hinglish: "Sidebar", en: "Sidebar" },
  closeMenuAria: { hi: "मेन्यू बंद करें", hinglish: "Menu band karein", en: "Close menu" },
  searchTitle: { hi: "खोजें", hinglish: "Khojein", en: "Search" },
  searchChatsAria: { hi: "बातचीत खोजें", hinglish: "Baatcheet khojein", en: "Search chats" },
  searchChatsPh: { hi: "बातचीत खोजें…", hinglish: "Baatcheet khojein…", en: "Search chats…" },
  myNotebook: { hi: "मेरी नोटबुक", hinglish: "Meri notebook", en: "My notebook" },
  myGallery: { hi: "मेरी गैलरी", hinglish: "Meri gallery", en: "My gallery" },
  plugins: { hi: "प्लगइन्स", hinglish: "Plugins", en: "Plugins" },
  schedule: { hi: "शेड्यूल", hinglish: "Schedule", en: "Schedule" },
  simulator: { hi: "सिम्युलेटर", hinglish: "Simulator", en: "Simulator" },
  loading: { hi: "लोड हो रहा है…", hinglish: "Load ho raha hai…", en: "Loading…" },
  historyOff: { hi: "इतिहास बंद है। सेटिंग्स में चालू करें।", hinglish: "History band hai. Settings mein chalu karein.", en: "History is off. Turn it on in Settings." },
  noChatsFound: { hi: "कोई बातचीत नहीं मिली।", hinglish: "Koi baatcheet nahi mili.", en: "No chats found." },
  noChats: { hi: "अभी कोई बातचीत नहीं है।", hinglish: "Abhi koi baatcheet nahi hai.", en: "No chats yet." },
  showShort: { hi: "छोटी चैट दिखाएँ ({n})", hinglish: "Chhoti chat dikhayein ({n})", en: "Show short chats ({n})" },
  hideShort: { hi: "छोटी चैट छुपाएँ", hinglish: "Chhoti chat chhupayein", en: "Hide short chats" },
  profileMenuAria: { hi: "प्रोफ़ाइल मेन्यू", hinglish: "Profile menu", en: "Profile menu" },
  plansTopup: { hi: "प्लान और टॉपअप", hinglish: "Plan aur top-up", en: "Plans & top-up" },
  language: { hi: "भाषा", hinglish: "Bhasha", en: "Language" },
  languageListAria: { hi: "भाषा चुनें", hinglish: "Bhasha chunein", en: "Choose language" },
  soon: { hi: "जल्द", hinglish: "Jald", en: "Soon" },
  usage: { hi: "उपयोग", hinglish: "Upyog", en: "Usage" },
  settings: { hi: "सेटिंग्स", hinglish: "Settings", en: "Settings" },
  help: { hi: "सहायता", hinglish: "Sahayta", en: "Help" },
  feedback: { hi: "फ़ीडबैक", hinglish: "Feedback", en: "Feedback" },
  qrReferral: { hi: "मेरा QR और रेफरल", hinglish: "Mera QR aur referral", en: "My QR & referral" },
  logout: { hi: "लॉग-आउट", hinglish: "Log out", en: "Log out" },
  login: { hi: "लॉग-इन करें", hinglish: "Log in karein", en: "Log in" },
  guest: { hi: "मेहमान", hinglish: "Guest", en: "Guest" },
  free: { hi: "फ़्री", hinglish: "Free", en: "Free" },
  comingSoon: { hi: "जल्द आएगा", hinglish: "Jald aayega", en: "Coming soon" },
  // ---- Chat screen ----
  chatLoading: { hi: "बातचीत लोड हो रही है…", hinglish: "Baatcheet load ho rahi hai…", en: "Loading conversation…" },
  guestHistoryNote: { hi: "मेहमान मोड में बातचीत सेव नहीं होती। लॉग-इन करने पर इतिहास मिलेगा।", hinglish: "Guest mode mein baatcheet save nahi hoti. Log in karne par history milegi.", en: "Chats are not saved in guest mode. Log in to get your history." },
  showMore: { hi: "और देखें", hinglish: "Aur dekhein", en: "Show more" },
  pinnedAria: { hi: "पिन की गई बातें", hinglish: "Pinned baatein", en: "Pinned chats" },
} as const;

export type UiKey = keyof typeof UI;

export function t(lang: SupportedLanguage, key: UiKey): string {
  return UI[key][lang];
}