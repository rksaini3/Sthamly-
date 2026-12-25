// Home par ab sirf apne agents: chunna, naya banana, edit aur share. Saath mein WhatsApp payment reminder ka card.

import { useEffect, useState } from "react";
import { useLang } from "../lib/langContext";
import { listCustomAgents, type CustomAgentItem } from "../api/client";
import { WHATSAPP_REMINDER_TOOL, type HomeTool } from "../lib/homeTools";
import { fetchNews, type NewsState } from "../api/news";
import { newsTopicFor } from "../lib/newsTopic";
import { readPrefs, writePrefs } from "../lib/prefs";
import { CustomAgentModal } from "./CustomAgentModal";
import "./RoleDashboard.css";

interface AgentHomeProps {
  getToken: () => Promise<string | null>;
  userId?: string;
  // Agent ke starter par: us agent ke nirdesh ke saath sawal chat mein jaata hai.
  onAskAgent: (text: string, agentId?: string) => void;
  // Chuna hua agent chat ko batate hain, taaki khud likhe sawal par bhi wahi agent jawab de.
  onSelectAgent?: (agentId: string | null) => void;
  onPickTool: (tool: HomeTool) => void;
}

const NEWS_SHOWN = 3;
const NEWS_DELAY_MS = 1500;

export function AgentHome({ getToken, userId, onAskAgent, onSelectAgent, onPickTool }: AgentHomeProps) {
  const { lang } = useLang();
  const [customOpen, setCustomOpen] = useState(false);
  const [customAgents, setCustomAgents] = useState<CustomAgentItem[]>([]);
  const [activeCustom, setActiveCustom] = useState<string | null>(null);
  const [editingAgent, setEditingAgent] = useState<CustomAgentItem | null>(null);
  const selectedAgent = customAgents.find((a) => a.id === activeCustom) ?? null;
  // Khabren band karne ka option: prefs mein save, Settings aur agent ke edit se bhi badalta hai.
  const [showNews, setShowNews] = useState(() => readPrefs().showNews);
  const [news, setNews] = useState<NewsState>({ status: "empty" });
  const [newsLoading, setNewsLoading] = useState(false);

  useEffect(() => {
    onSelectAgent?.(activeCustom);
  }, [activeCustom, onSelectAgent]);

  function hideNews() {
    writePrefs({ ...readPrefs(), showNews: false });
    setShowNews(false);
  }

  // Agent chuna ho to uske naam aur nirdesh se khabar ka vishay; warna aam khabren.
  const newsTopic = selectedAgent ? newsTopicFor(`${selectedAgent.name} ${selectedAgent.instructions}`) : "general";

  useEffect(() => {
    if (!showNews) return;
    const ctrl = new AbortController();
    setNews({ status: "empty" });
    setNewsLoading(true);
    // Khabron ka fetch pehli screen ke baad, taaki LCP na ruke.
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

  return (
    <section className="role-dash" aria-label={lang === "en" ? "My agents" : "मेरे एजेंट"}>
      <div className="role-dash-head">
        {selectedAgent ? (
          <>
            <div className="role-dash-title">
              <span className="role-dash-name">{`${selectedAgent.name} ${lang === "en" ? "agent" : "एजेंट"}`}</span>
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
            <span className="role-dash-name">{lang === "en" ? "My agents" : "मेरे एजेंट"}</span>
            <span className="role-dash-tag">{lang === "en" ? "Create an agent for your own work" : "अपने काम के हिसाब से एजेंट बनाएँ"}</span>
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
      </div>

      <div className="role-dash-body">
        {selectedAgent && selectedAgent.starters.some((t) => t.trim()) && (
          <div className="role-dash-actions">
            {selectedAgent.starters.filter((t) => t.trim()).map((text, i) => (
              <button key={i} type="button" className="role-dash-action" onClick={() => onAskAgent(text, selectedAgent.id)}>
                <span className="role-dash-action-title">{text}</span>
              </button>
            ))}
          </div>
        )}

        <div className="role-dash-actions">
          <button type="button" className="role-dash-action" onClick={() => onPickTool(WHATSAPP_REMINDER_TOOL)}>
            <span className="role-dash-action-title">{WHATSAPP_REMINDER_TOOL.title[lang]}</span>
            <span className="role-dash-action-hint">{WHATSAPP_REMINDER_TOOL.hint[lang]}</span>
          </button>
        </div>

        {/* Khabar tabhi dikhe jab asli khabren aayen: loading, khaali ya error par section chhupa rahe. */}
        {showNews && !newsLoading && news.status === "ok" && news.items.length > 0 && (
          <div className="role-dash-news" aria-label={lang === "en" ? "Today's top news" : "आज की ताज़ा खबरें"}>
            <div className="role-dash-news-top">
              <span className="role-dash-news-head">{lang === "en" ? "Today's top news" : "आज की ताज़ा खबरें"}</span>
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
                  onAskAgent(
                    lang === "en"
                      ? `Give me a short, simple summary of this news: "${item.title}". Then tell me which people and kinds of work it could affect. You don't know my work, so don't guess about it; only describe the impact that follows from the news itself.`
                      : `इस खबर का आसान भाषा में छोटा सार दो: "${item.title}"। फिर बताओ कि इसका असर किन लोगों और किन कामों पर पड़ सकता है। मेरा काम तुम्हें नहीं पता, इसलिए मेरे काम के बारे में अंदाज़ा मत लगाना; सिर्फ़ खबर से जुड़ा असर बताओ।`,
                    selectedAgent?.id,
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
