// Sthamly AI web: rol ka dashboard, chat ke ऊपर हमेशा. Rol badlo to yahin ka hissa badlta hai.
// Chat neeche waise hi chalti hai (ChatGPT jaisi). Dashboard mein: rol ke tabs, "+ रोल", khabron ki patti, aur rol ke shortcut.
// Naye numbers ya fake data yahan nahi hai. Khabar par tap karne se chat mein sawal pehle se bhar jaata hai, bhejna user ke haath mein.

import { useEffect, useState } from "react";
import { useLang } from "../lib/langContext";
import { fetchNews, type NewsState } from "../api/news";
import { newsTopicFor } from "../lib/newsTopic";
import { HOME_CATEGORIES, HOME_TOOLS, type HomeCategoryId, type HomeTool } from "../lib/homeTools";
import { readPrefs, writePrefs, type PickableRole } from "../lib/prefs";
import { FarmerLive } from "./FarmerLive";
import { SmartPromptBar } from "./SmartPromptBar";
import "./RoleDashboard.css";
import { CustomAgentModal } from "./CustomAgentModal";
import { CreateRoomModal } from "./CreateRoomModal";
import { listCustomAgents, type CustomAgentItem } from "../api/client";

// Naya key: purani "band" wali pasand ab lagu nahi hoti, dashboard hamesha khula shuru hota hai.

// Chat ke upar kaun se rol ka dashboard dikhe. Voice aur chhupe rol nahi.
// Creator bhi wahi dashboard lega jo Business aur Student ko milta hai (tabs, shortcut, tools). Khabar feed nahi hai, to khabar nahi dikhti.
export const DASHBOARD_ROLES: readonly HomeCategoryId[] = ["general"];
function agentTagline(agent: CustomAgentItem, lang: "hi" | "en"): string {
  const first = agent.instructions.split(/[\n.।]/)[0]?.trim() ?? "";
  if (first.length === 0) return lang === "en" ? "Your custom agent" : "आपका कस्टम एजेंट";
  return first.length > 90 ? `${first.slice(0, 90)}…` : first;
}

export function isDashboardRole(id: HomeCategoryId): boolean {
  return DASHBOARD_ROLES.includes(id);
}

const ROLE_TAGLINE: Partial<Record<HomeCategoryId, { hi: string; en: string }>> = {
  developer: { hi: "कोड, एरर और SQL/Excel फ़ॉर्मूला, एक जगह", en: "Code, errors and SQL/Excel formulas, in one place" },
  research: { hi: "सारांश, स्रोतों के साथ जवाब और तुलना तालिका", en: "Summaries, sourced answers and comparison tables" },
  writer: { hi: "पोस्ट, ब्लॉग, ईमेल और लिखे हुए का सुधार", en: "Posts, blogs, emails and writing improvements" },
  general: { hi: "कुछ भी पूछें, नीचे लिखकर बात करें", en: "Ask anything, type below to chat" },
  seller: { hi: "अपने प्रोडक्ट की लिस्टिंग और फ़ोटो का काम यहाँ से", en: "Product listings and photo work, from here" },
  farmer: { hi: "मंडी भाव और मौसम, सीधे ऊपर", en: "Mandi prices and weather, right here" },
  study: { hi: "पढ़ाई के नोट्स, सवाल और निबंध, एक जगह", en: "Study notes, questions and essays, in one place" },
  legal: { hi: "नोटिस, शिकायत और आवेदन के ढाँचे", en: "Templates for notices, complaints and applications" },
  financial: { hi: "बाज़ार और अर्थव्यवस्था की ताज़ा खबरें", en: "Latest market and economy news" },
};

const NEWS_TITLE: Partial<Record<HomeCategoryId, { hi: string; en: string }>> = {
  general: { hi: "आज की ताज़ा खबरें", en: "Today's top news" },
  seller: { hi: "बिज़नेस के लिए ताज़ा खबरें", en: "Latest business news" },
  financial: { hi: "बाज़ार और अर्थव्यवस्था की ताज़ा खबरें", en: "Latest market and economy news" },
  farmer: { hi: "किसानों के लिए ताज़ा खबरें", en: "Latest news for farmers" },
  study: { hi: "पढ़ाई से जुड़ी खबरें", en: "News related to studies" },
  legal: { hi: "कानूनी ताज़ा खबरें", en: "Latest legal news" },
};
// Jin roles ki khabar feed nahi hai, unmein khabron ka hissa nahi dikhta (sirf tool cards).

const NEWS_SHOWN = 3;
const NEWS_DELAY_MS = 1500;


interface RoleDashboardProps {
  active: HomeCategoryId;
  roles: PickableRole[];
  onChangeCategory: (id: HomeCategoryId) => void;
  onPickTool: (tool: HomeTool) => void;
  // agentId: agent ke starter par diya jaata hai, taaki chat mein us agent ke nirdesh aur apps lagein.
  onAskAboutNews: (text: string, agentId?: string) => void;
  // Agent Room bana to us room par le jao (ChatPage navigate karta hai).
  onOpenRoom?: (code: string) => void;
  onSaveRoles: (roles: PickableRole[]) => void;
  getToken: () => Promise<string | null>;
  userId?: string;
  onSendPrompt?: (text: string) => void;
  // Chuna hua agent chat ko batate hain, taaki khud likhe sawal par bhi wahi agent jawab de.
  onSelectAgent?: (agentId: string | null) => void;
}

// Decision Room ka home par बटन छिपा है (कोड और /room/:code वैसे ही चालू हैं)। वापस लाने के लिए true करें।
export const SHOW_DECISION_ROOM = false;

export function RoleDashboard({ active, onPickTool, onAskAboutNews, onOpenRoom, getToken, userId, onSendPrompt, onSelectAgent }: RoleDashboardProps) {
  const { lang } = useLang();
  const [customOpen, setCustomOpen] = useState(false);
  const [roomOpen, setRoomOpen] = useState(false);
  const [customAgents, setCustomAgents] = useState<CustomAgentItem[]>([]);
  const [activeCustom, setActiveCustom] = useState<string | null>(null);
  const [editingAgent, setEditingAgent] = useState<CustomAgentItem | null>(null);
  const selectedAgent = customAgents.find((a) => a.id === activeCustom) ?? null;

  useEffect(() => {
    onSelectAgent?.(activeCustom);
  }, [activeCustom, onSelectAgent]);

  // Apne bane agent load karo, aur har badlav ke baad taaza list lo.
  async function reloadAgents() {
    try {
      const token = await getToken();
      if (!token) return;
      const res = await listCustomAgents(token);
      setCustomAgents(res.agents);
    } catch {
      // Load na ho to tabs nahi dikhte; chat chalti rehti hai.
    }
  }
  useEffect(() => {
    void reloadAgents();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId]);
  const [newsLoading, setNewsLoading] = useState(false);
  // Khabren band karne ka option: prefs mein save, Settings aur agent ke edit se bhi badalta hai.
  const [showNews, setShowNews] = useState(() => readPrefs().showNews);
  function hideNews() {
    writePrefs({ ...readPrefs(), showNews: false });
    setShowNews(false);
  }
  const [news, setNews] = useState<NewsState>({ status: "empty" });

  // Custom agent ho to uske naam aur nirdesh se khabar ka vishay; warna active category se.
  const newsTopic: HomeCategoryId = selectedAgent ? (newsTopicFor(`${selectedAgent.name} ${selectedAgent.instructions}`) as HomeCategoryId) : active;

  useEffect(() => {
    if (!showNews || !isDashboardRole(newsTopic) || !NEWS_TITLE[newsTopic]) return;
    const ctrl = new AbortController();
    setNews({ status: "empty" });
    setNewsLoading(true);
    // Khabron ka fetch pehli screen (chat, greeting) ke baad. Ye network ki lambi chain mein LCP ko nahi rokta.
    const timer = window.setTimeout(() => {
      void fetchNews(newsTopic, lang, ctrl.signal).then((state) => {
        if (ctrl.signal.aborted) return;
        setNewsLoading(false);
        setNews(state.status === "ok" ? { status: "ok", items: state.items.slice(0, NEWS_SHOWN) } : state);
      });
    }, NEWS_DELAY_MS);
    return () => {
      window.clearTimeout(timer);
      ctrl.abort();
    };
  }, [newsTopic, lang, showNews]);

  if (!isDashboardRole(active)) return null;

  const category = HOME_CATEGORIES.find((c) => c.id === active);
  const tools = HOME_TOOLS[active];

  return (
    <section className="role-dash" aria-label={`${category?.label[lang] ?? ""} ${lang === "en" ? "dashboard" : "डैशबोर्ड"}`} data-role-dash={active}>
      <div className="role-dash-head">
        {selectedAgent ? (
          <>
            <div className="role-dash-title">
              <span className="role-dash-name">{`${selectedAgent.name} ${lang === "en" ? "agent" : "एजेंट"}`}</span>
              <span className="role-dash-tag">{agentTagline(selectedAgent, lang)}</span>
            </div>
            {!selectedAgent.shared && (
              <button
                type="button"
                className="role-dash-agent-more"
                aria-label={lang === "en" ? "Agent options" : "एजेंट के विकल्प"}
                onClick={() => setEditingAgent(selectedAgent)}
              >
                ⋯
              </button>
            )}
          </>
        ) : (
          <div className="role-dash-title">
            <span className="role-dash-name">{category ? (lang === "en" ? `${category.label.en} agent` : `${category.label.hi} एजेंट`) : ""}</span>
            <span className="role-dash-tag">{ROLE_TAGLINE[active]?.[lang] ?? ""}</span>
          </div>
        )}
      </div>

      <div className="role-dash-tabs">
        {customAgents.map((a) => (
          <button
            key={a.id}
            type="button"
            role="tab"
            aria-selected={a.id === activeCustom}
            className={a.id === activeCustom ? "role-dash-tab role-dash-tab-active" : "role-dash-tab"}
            onClick={() => setActiveCustom(a.id)}
          >
            {a.name}
          </button>
        ))}
        <button type="button" className="role-dash-tab role-dash-tab-add" onClick={() => setCustomOpen(true)}>
          {lang === "en" ? "+ My agent" : "+ मेरा एजेंट"}
        </button>
        {SHOW_DECISION_ROOM && onOpenRoom && (
          <button type="button" className="role-dash-tab role-dash-tab-add" onClick={() => setRoomOpen(true)}>
            {lang === "en" ? "🤝 Decision room" : "🤝 डिसीजन रूम"}
          </button>
        )}
      </div>

      {(
        <div className="role-dash-body">
          {!selectedAgent && active === "farmer" && (
            <details className="role-dash-farmer">
              <summary>{lang === "en" ? "See mandi prices and weather" : "मंडी भाव और मौसम देखें"}</summary>
              <FarmerLive getToken={getToken} />
            </details>
          )}

          {!selectedAgent && userId && onSendPrompt && <SmartPromptBar key={active} userId={userId} category={active} onSend={onSendPrompt} />}

          {selectedAgent && selectedAgent.starters.some((t) => t.trim()) && (
            <div className="role-dash-actions">
              {selectedAgent.starters.filter((t) => t.trim()).map((text, i) => (
                <button key={i} type="button" className="role-dash-action" onClick={() => onAskAboutNews(text, selectedAgent.id)}>
                  <span className="role-dash-action-title">{text}</span>
                </button>
              ))}
            </div>
          )}

          {!selectedAgent && tools.length > 0 && (
            <div className="role-dash-actions">
              {tools.map((tool) => (
                <button key={tool.id} type="button" className="role-dash-action" onClick={() => onPickTool(tool)}>
                  <span className="role-dash-action-title">{tool.title[lang]}</span>
                  <span className="role-dash-action-hint">{tool.hint[lang]}</span>
                </button>
              ))}
            </div>
          )}

          {/* Khabar tabhi dikhe jab asli khabren aayen: loading, khaali ya error par section chhupa rahe. */}
          {showNews && NEWS_TITLE[newsTopic] && !newsLoading && news.status === "ok" && news.items.length > 0 && (
          <div className="role-dash-news" aria-label={NEWS_TITLE[newsTopic]?.[lang]}>
            <div className="role-dash-news-top">
              <span className="role-dash-news-head">{NEWS_TITLE[newsTopic]?.[lang]}</span>
              <button type="button" className="role-dash-news-hide" onClick={hideNews}>
                {lang === "en" ? "Hide news" : "खबरें छिपाएँ"}
              </button>
            </div>
            {news.items.map((item) => (
                <button
                  key={item.link}
                  type="button"
                  className="role-dash-news-item"
                  onClick={() => {
                    onAskAboutNews(
                      lang === "en"
                        ? `Give me a short, simple summary of this news: "${item.title}". Then tell me which people and kinds of work it could affect. You don't know my work, so don't guess about it; only describe the impact that follows from the news itself.`
                        : `इस खबर का आसान भाषा में छोटा सार दो: "${item.title}"। फिर बताओ कि इसका असर किन लोगों और किन कामों पर पड़ सकता है। मेरा काम तुम्हें नहीं पता, इसलिए मेरे काम के बारे में अंदाज़ा मत लगाना; सिर्फ़ खबर से जुड़ा असर बताओ।`,
                    );
                  }}
                >
                  <span className="role-dash-news-title">{item.title}</span>
                  {item.source && <span className="role-dash-news-source">{item.source}</span>}
                </button>
              ))}
          </div>
          )}
        </div>
      )}

      {editingAgent && (
        <CustomAgentModal
          lang={lang}
          agent={editingAgent}
          getToken={getToken}
          onClose={() => {
            setEditingAgent(null);
            setShowNews(readPrefs().showNews);
            void reloadAgents();
          }}
          onSaved={() => {
            setEditingAgent(null);
            setShowNews(readPrefs().showNews);
            void reloadAgents();
          }}
          onDeleted={(id) => {
            setActiveCustom((cur) => (cur === id ? null : cur));
            void reloadAgents();
          }}
        />
      )}
      {SHOW_DECISION_ROOM && roomOpen && onOpenRoom && (
        <CreateRoomModal
          agents={customAgents}
          getToken={getToken}
          onClose={() => setRoomOpen(false)}
          onCreated={(code) => {
            setRoomOpen(false);
            onOpenRoom(code);
          }}
        />
      )}

      {customOpen && (
        <CustomAgentModal
          lang={lang}
          getToken={getToken}
          onClose={() => {
            setCustomOpen(false);
            void reloadAgents();
          }}
          onSaved={(saved) => {
            setCustomOpen(false);
            setActiveCustom(saved.id);
            void reloadAgents();
          }}
        />
      )}
    </section>
  );
}
