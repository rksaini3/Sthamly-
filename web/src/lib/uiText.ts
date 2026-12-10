// Sthamly AI web: UI ke shabd teeno bhashaon mein. Naya shabd jodein to teeno jagah bharein.
// Abhi main screen (header, tabs, cards, composer) yahan se chalte hain. Baaki screens agle kadam mein.

import type { SupportedLanguage } from "./languages";

const UI = {
  newChat: { hi: "नई बातचीत", en: "New chat" },
  menuOpen: { hi: "मेन्यू खोलें", en: "Open menu" },
  upgrade: { hi: "Upgrade", en: "Upgrade" },
  booster: { hi: "+ Booster", en: "+ Booster" },
  composerPlaceholder: { hi: "अपना सवाल लिखें…", en: "Type your question…" },
  qrSoon: { hi: "QR जल्द आ रहा है", en: "QR coming soon" },
  creditsLeft: { hi: "बचे क्रेडिट", en: "Credits left" },
  creditsLeftShort: { hi: "बचे", en: "Left" },
  creditsUsed: { hi: "खर्च", en: "Used" },
  planFree: { hi: "फ्री प्लान", en: "Free plan" },
  planBasic: { hi: "बेसिक प्लान", en: "Basic plan" },
  planPro: { hi: "प्रो प्लान", en: "Pro plan" },
  planSuper: { hi: "सुपर प्लान", en: "Super plan" },
  planLoading: { hi: "प्लान", en: "Plan" },
  toolsAria: { hi: "टूल", en: "Tools" },
  categoriesAria: { hi: "श्रेणियाँ", en: "Categories" },
  // ---- Sidebar ----
  pinnedGroup: { hi: "पिन की गई", en: "Pinned" },
  groupToday: { hi: "आज", en: "Today" },
  groupWeek: { hi: "पिछले 7 दिन", en: "Last 7 days" },
  groupMonth: { hi: "पिछले 30 दिन", en: "Last 30 days" },
  groupOlder: { hi: "पहले", en: "Earlier" },
  pinOn: { hi: "पिन हटाएँ", en: "Unpin" },
  pinOff: { hi: "पिन करें", en: "Pin" },
  deleteChat: { hi: "हटाएँ", en: "Delete" },
  deleteChatAria: { hi: "बातचीत हटाएँ", en: "Delete chat" },
  sidebarAria: { hi: "साइड बार", en: "Sidebar" },
  closeMenuAria: { hi: "मेन्यू बंद करें", en: "Close menu" },
  searchTitle: { hi: "खोजें", en: "Search" },
  searchChatsAria: { hi: "बातचीत खोजें", en: "Search chats" },
  searchChatsPh: { hi: "बातचीत खोजें…", en: "Search chats…" },
  myNotebook: { hi: "मेरी नोटबुक", en: "My notebook" },
  myGallery: { hi: "मेरी गैलरी", en: "My gallery" },
  plugins: { hi: "प्लगइन्स", en: "Plugins" },
  schedule: { hi: "शेड्यूल", en: "Schedule" },
  loading: { hi: "लोड हो रहा है…", en: "Loading…" },
  historyOff: { hi: "इतिहास बंद है। सेटिंग्स में चालू करें।", en: "History is off. Turn it on in Settings." },
  noChatsFound: { hi: "कोई बातचीत नहीं मिली।", en: "No chats found." },
  noChats: { hi: "अभी कोई बातचीत नहीं है।", en: "No chats yet." },
  showShort: { hi: "छोटी चैट दिखाएँ ({n})", en: "Show short chats ({n})" },
  hideShort: { hi: "छोटी चैट छुपाएँ", en: "Hide short chats" },
  profileMenuAria: { hi: "प्रोफ़ाइल मेन्यू", en: "Profile menu" },
  plansTopup: { hi: "प्लान और टॉपअप", en: "Plans & top-up" },
  language: { hi: "भाषा", en: "Language" },
  languageListAria: { hi: "भाषा चुनें", en: "Choose language" },
  soon: { hi: "जल्द", en: "Soon" },
  usage: { hi: "उपयोग", en: "Usage" },
  settings: { hi: "सेटिंग्स", en: "Settings" },
  help: { hi: "सहायता", en: "Help" },
  feedback: { hi: "फ़ीडबैक", en: "Feedback" },
  qrReferral: { hi: "मेरा QR और रेफरल", en: "My QR & referral" },
  logout: { hi: "लॉग-आउट", en: "Log out" },
  login: { hi: "लॉग-इन करें", en: "Log in" },
  guest: { hi: "मेहमान", en: "Guest" },
  free: { hi: "फ़्री", en: "Free" },
  comingSoon: { hi: "जल्द आएगा", en: "Coming soon" },
  // ---- Chat screen ----
  chatLoading: { hi: "बातचीत लोड हो रही है…", en: "Loading conversation…" },
  guestHistoryNote: { hi: "मेहमान मोड में बातचीत सेव नहीं होती। लॉग-इन करने पर इतिहास मिलेगा।", en: "Chats are not saved in guest mode. Log in to get your history." },
  showMore: { hi: "और देखें", en: "Show more" },
  pinnedAria: { hi: "पिन की गई बातें", en: "Pinned chats" },
} as const;

export type UiKey = keyof typeof UI;

export function t(lang: SupportedLanguage, key: UiKey): string {
  return UI[key][lang];
}