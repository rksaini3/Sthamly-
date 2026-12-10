// Sthamly AI web: rol ka dashboard, chat ke ऊपर हमेशा. Rol badlo to yahin ka hissa badlta hai.
// Chat neeche waise hi chalti hai (ChatGPT jaisi). Dashboard mein: rol ke tabs, "+ रोल", khabron ki patti, aur rol ke shortcut.
// Naye numbers ya fake data yahan nahi hai. Khabar par tap karne se chat mein sawal pehle se bhar jaata hai, bhejna user ke haath mein.

import { useEffect, useState } from "react";
import { fetchNews, type NewsState } from "../api/news";
import { HOME_CATEGORIES, HOME_TOOLS, type HomeCategoryId, type HomeTool } from "../lib/homeTools";
import type { PickableRole } from "../lib/prefs";
import { FarmerLive } from "./FarmerLive";
import { SmartPromptBar } from "./SmartPromptBar";
import { RolePicker } from "./RolePicker";
import "./RoleDashboard.css";

// Naya key: purani "band" wali pasand ab lagu nahi hoti, dashboard hamesha khula shuru hota hai.
const COLLAPSE_KEY = "sthamly.roleDash.open.v2";

// Chat ke upar kaun se rol ka dashboard dikhe. Voice aur chhupe rol nahi.
// Creator bhi wahi dashboard lega jo Business aur Student ko milta hai (tabs, shortcut, tools). Khabar feed nahi hai, to khabar nahi dikhti.
export const DASHBOARD_ROLES: readonly HomeCategoryId[] = ["seller", "financial", "study", "creator"];
export function isDashboardRole(id: HomeCategoryId): boolean {
  return DASHBOARD_ROLES.includes(id);
}

const ROLE_TAGLINE: Partial<Record<HomeCategoryId, string>> = {
  general: "कुछ भी पूछो, नीचे लिखकर बात करो",
  seller: "अपने प्रोडक्ट की लिस्टिंग और फ़ोटो का काम यहाँ से",
  farmer: "मंडी भाव और मौसम, सीधे ऊपर",
  study: "पढ़ाई के नोट्स, सवाल और निबंध, एक जगह",
  legal: "नोटिस, शिकायत और आवेदन के ढाँचे",
  financial: "बाज़ार और अर्थव्यवस्था की ताज़ा खबरें",
};

const NEWS_TITLE: Partial<Record<HomeCategoryId, string>> = {
  general: "आज की ताज़ा खबरें",
  seller: "बिज़नेस के लिए ताज़ा खबरें",
  financial: "बाज़ार और अर्थव्यवस्था की ताज़ा खबरें",
  farmer: "किसानों के लिए ताज़ा खबरें",
  study: "पढ़ाई से जुड़ी खबरें",
  legal: "कानूनी ताज़ा खबरें",
};
// Jin roles ki khabar feed nahi hai, unmein khabron ka hissa nahi dikhta (sirf tool cards).

const NEWS_SHOWN = 3;
const NEWS_DELAY_MS = 1500;

// Default khula. Sirf wahi "band" hota hai jo user ne v2 mein khud band kiya.
function readCollapsed(): boolean {
  try {
    return localStorage.getItem(COLLAPSE_KEY) === "1";
  } catch {
    return false;
  }
}

function writeCollapsed(value: boolean): void {
  try {
    localStorage.setItem(COLLAPSE_KEY, value ? "1" : "0");
  } catch {
    // Storage na mile to bhi dashboard chalta hai.
  }
}

interface RoleDashboardProps {
  active: HomeCategoryId;
  roles: PickableRole[];
  onChangeCategory: (id: HomeCategoryId) => void;
  onPickTool: (tool: HomeTool) => void;
  onAskAboutNews: (text: string) => void;
  // Har badlav par (chat bheji ya khabar chuni) dashboard chhup jaata hai. Ye sirf ginti badhane ka signal hai.
  collapseTick: number;
  onSaveRoles: (roles: PickableRole[]) => void;
  getToken: () => Promise<string | null>;
  userId?: string;
  onSendPrompt?: (text: string) => void;
}

export function RoleDashboard({ active, roles, onChangeCategory, onPickTool, onAskAboutNews, onSaveRoles, getToken, collapseTick, userId, onSendPrompt }: RoleDashboardProps) {
  const [collapsed, setCollapsed] = useState<boolean>(() => readCollapsed());

  useEffect(() => {
    if (collapseTick === 0) return;
    setCollapsed(true);
    writeCollapsed(true);
  }, [collapseTick]);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [newsLoading, setNewsLoading] = useState(false);
  const [news, setNews] = useState<NewsState>({ status: "empty" });

  useEffect(() => {
    if (!isDashboardRole(active) || !NEWS_TITLE[active]) return;
    const ctrl = new AbortController();
    setNews({ status: "empty" });
    setNewsLoading(true);
    // Khabron ka fetch pehli screen (chat, greeting) ke baad. Ye network ki lambi chain mein LCP ko nahi rokta.
    const timer = window.setTimeout(() => {
      void fetchNews(active, ctrl.signal).then((state) => {
        if (ctrl.signal.aborted) return;
        setNewsLoading(false);
        setNews(state.status === "ok" ? { status: "ok", items: state.items.slice(0, NEWS_SHOWN) } : state);
      });
    }, NEWS_DELAY_MS);
    return () => {
      window.clearTimeout(timer);
      ctrl.abort();
    };
  }, [active]);

  if (!isDashboardRole(active)) return null;

  const category = HOME_CATEGORIES.find((c) => c.id === active);
  const tools = HOME_TOOLS[active];
  const tabs = HOME_CATEGORIES.filter((c) => c.id !== "voice" && roles.includes(c.id as PickableRole));

  function toggle(): void {
    const next = !collapsed;
    setCollapsed(next);
    writeCollapsed(next);
  }

  return (
    <section className="role-dash" aria-label={`${category?.label.hi ?? ""} डैशबोर्ड`} data-role-dash={active}>
      <div className="role-dash-head">
        <div className="role-dash-title">
          <span className="role-dash-name">{category?.label.hi}</span>
          <span className="role-dash-tag">{ROLE_TAGLINE[active] ?? ""}</span>
        </div>
        <button type="button" className="role-dash-toggle" onClick={toggle} aria-expanded={!collapsed}>
          {collapsed ? "खोलें" : "छिपाएँ"}
        </button>
      </div>

      <div className="role-dash-tabs">
        {/* "+ श्रेणी" tablist ke bahar hai, taaki tablist mein sirf role="tab" wale bachche hon. */}
        <div role="tablist" aria-label="श्रेणी चुनें" style={{ display: "contents" }}>
          {tabs.map((cat) => (
            <button
              key={cat.id}
              type="button"
              role="tab"
              aria-selected={cat.id === active}
              className={cat.id === active ? "role-dash-tab role-dash-tab-active" : "role-dash-tab"}
              onClick={() => onChangeCategory(cat.id)}
            >
              {cat.label.hi}
            </button>
          ))}
        </div>
        <button type="button" className="role-dash-tab role-dash-tab-add" onClick={() => setPickerOpen(true)}>
          + एजेंट
        </button>
      </div>

      {!collapsed && (
        <div className="role-dash-body">
          {active === "farmer" && (
            <details className="role-dash-farmer">
              <summary>मंडी भाव और मौसम देखें</summary>
              <FarmerLive getToken={getToken} />
            </details>
          )}

          {userId && onSendPrompt && <SmartPromptBar key={active} userId={userId} category={active} onSend={onSendPrompt} />}

          {tools.length > 0 && (
            <div className="role-dash-actions">
              {tools.map((tool) => (
                <button key={tool.id} type="button" className="role-dash-action" onClick={() => onPickTool(tool)}>
                  <span className="role-dash-action-title">{tool.title.hi}</span>
                  <span className="role-dash-action-hint">{tool.hint.hi}</span>
                </button>
              ))}
            </div>
          )}

          {NEWS_TITLE[active] && (
          <div className="role-dash-news" aria-label={NEWS_TITLE[active]}>
            <span className="role-dash-news-head">{NEWS_TITLE[active]}</span>
            {newsLoading && <p className="role-dash-news-note">खबरें लोड हो रही हैं…</p>}
            {!newsLoading && news.status === "empty" && <p className="role-dash-news-note">अभी कोई खबर नहीं मिली।</p>}
            {!newsLoading && news.status === "error" && <p className="role-dash-news-note">खबरें अभी नहीं आ पा रहीं। थोड़ी देर बाद देखें।</p>}
            {!newsLoading && news.status === "ok" &&
              news.items.map((item) => (
                <button
                  key={item.link}
                  type="button"
                  className="role-dash-news-item"
                  onClick={() => {
                    setCollapsed(true);
                    writeCollapsed(true);
                    onAskAboutNews(`इस खबर का आसान भाषा में छोटा सार दो, और बताओ इसका मेरे काम पर क्या असर हो सकता है: "${item.title}"`);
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

      {pickerOpen && (
        <RolePicker
          selected={roles}
          onClose={() => setPickerOpen(false)}
          onSave={(next) => {
            onSaveRoles(next);
            setPickerOpen(false);
          }}
        />
      )}
    </section>
  );
}
