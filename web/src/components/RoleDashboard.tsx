// Sthamly AI web: rol ka dashboard, chat ke ऊपर हमेशा. Rol badlo to yahin ka hissa badlta hai.
// Chat neeche waise hi chalti hai (ChatGPT jaisi). Dashboard sirf shortcut aur rol ki jaankari dikhata hai.
// Naye numbers ya fake data yahan nahi hai. Jo data hai (jaise mandi/mausam) wahi dikhta hai.

import { useState } from "react";
import { HOME_CATEGORIES, HOME_TOOLS, type HomeCategoryId, type HomeTool } from "../lib/homeTools";
import { FarmerLive } from "./FarmerLive";
import "./RoleDashboard.css";

const COLLAPSE_KEY = "sthamly.roleDash.collapsed";

// Chat ke upar kaun se rol ka dashboard dikhe. Voice aur chhupe rol nahi.
const DASHBOARD_ROLES: readonly HomeCategoryId[] = ["general", "seller", "farmer"];

const ROLE_TAGLINE: Partial<Record<HomeCategoryId, string>> = {
  general: "कुछ भी पूछो, नीचे लिखकर बात करो",
  seller: "अपने प्रोडक्ट की लिस्टिंग और फ़ोटो का काम यहाँ से",
  farmer: "मंडी भाव और मौसम, सीधे ऊपर",
};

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
  roles: readonly HomeCategoryId[];
  onChangeCategory: (id: HomeCategoryId) => void;
  onPickTool: (tool: HomeTool) => void;
  getToken: () => Promise<string | null>;
}

export function RoleDashboard({ active, roles, onChangeCategory, onPickTool, getToken }: RoleDashboardProps) {
  const [collapsed, setCollapsed] = useState<boolean>(() => readCollapsed());

  if (!DASHBOARD_ROLES.includes(active)) return null;

  const category = HOME_CATEGORIES.find((c) => c.id === active);
  const tools = HOME_TOOLS[active].slice(0, 4);
  const tabs = HOME_CATEGORIES.filter((c) => c.id !== "voice" && roles.includes(c.id));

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

      <div className="role-dash-tabs" role="tablist" aria-label="रोल चुनें">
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

      {!collapsed && (
        <div className="role-dash-body">
          {active === "farmer" && <FarmerLive getToken={getToken} />}
          {tools.length > 0 && (
            <div className="role-dash-actions" role="list">
              {tools.map((tool) => (
                <button key={tool.id} type="button" role="listitem" className="role-dash-action" onClick={() => onPickTool(tool)}>
                  <span className="role-dash-action-title">{tool.title.hi}</span>
                  <span className="role-dash-action-hint">{tool.hint.hi}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
