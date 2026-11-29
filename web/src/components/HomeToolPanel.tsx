// Sthamly AI web: tool cards aur category tabs. Dono composer ke upar tairte hain.
// Order: pehle 4 cards (upar), phir tabs (sabse neeche, input box ke ठीक ऊपर).
// Har card ke daayen taraf: Before -> After demo aur 2 credit ka badge.
// Demo ki tasveeren web/public/demo/<tool-id>-before.jpg aur <tool-id>-after.jpg mein rakhein.
// Tasveer na ho to demo chhup jaata hai, card bina demo ke bhi theek dikhta hai.
// Legal tab par chhota disclaimer dikhta hai.
// "बोलकर" tab sirf tab dikhta hai jab showVoice = true (flag "voice" chalu ho).
// Shabd bhasha ke hisaab se (useLang). Card dabane par parent ko tool dete hain.

import { useState } from "react";
import { PushToTalkButton } from "../voice/PushToTalkButton";
import { useLang } from "../lib/langContext";
import { t } from "../lib/uiText";
import { HOME_CATEGORIES, HOME_TOOLS, type HomeCategoryId, type HomeIconName, type HomeTool } from "../lib/homeTools";
import "./HomeWorkspace.css";
import "./HomeToolPanel.css";
import "./HomeVoice.css";

interface HomeToolPanelProps {
  active: HomeCategoryId;
  onChangeCategory: (id: HomeCategoryId) => void;
  onPickTool: (tool: HomeTool) => void;
  // "Bolkar" tab: bola hua text seedha bheja jaata hai (zero-prompt).
  onSpeak?: (text: string) => void;
  getToken?: () => Promise<string | null>;
  onMicError?: (message: string, code?: string) => void;
  voiceDisabled?: boolean;
  // "voice" flag chalu hai? Band ho to "बोलकर" tab nahi dikhega.
  showVoice?: boolean;
}

// Har card ka credit badge. Abhi sab cards par 2 credit.
const CARD_CREDITS = 2;

const LEGAL_DISCLAIMER = {
  hi: "यह सिर्फ़ जानकारी के लिए है, कानूनी सलाह नहीं। ज़रूरत हो तो वकील से मिलें।",
  hinglish: "Yeh sirf jaankari ke liye hai, kaanooni salaah nahi. Zaroorat ho to vakil se milein.",
  en: "For information only, not legal advice. Consult a lawyer if needed.",
} as const;

function ToolIcon({ name }: { name: HomeIconName }) {
  const common = { width: 18, height: 18, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, "aria-hidden": true };
  switch (name) {
    case "chat":
      return <svg {...common}><path d="M21 12a8 8 0 0 1-11.5 7.2L4 21l1.8-5.2A8 8 0 1 1 21 12z" /></svg>;
    case "image":
      return <svg {...common}><rect x="3" y="4" width="18" height="16" rx="2" /><circle cx="9" cy="10" r="2" /><path d="M21 16l-5-5-8 8" /></svg>;
    case "doc":
      return <svg {...common}><path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z" /><path d="M14 3v6h6M8 13h8M8 17h5" /></svg>;
    case "chart":
      return <svg {...common}><path d="M4 20V10M10 20V4M16 20v-7M22 20H2" /></svg>;
  }
}

// Credit ke saath chhota bijli (bolt) icon. Emoji nahi, SVG.
function BoltIcon() {
  return (
    <svg width={12} height={12} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M13 2 3 14h9l-1 8 10-12h-9l1-8z" />
    </svg>
  );
}

function ArrowIcon() {
  return (
    <svg width={14} height={14} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M5 12h14M13 6l6 6-6 6" />
    </svg>
  );
}

// Before -> After demo. Tasveer load na ho to poora demo chhup jaata hai.
function DemoPair({ id }: { id: string }) {
  const [broken, setBroken] = useState(false);
  if (broken) return null;
  const hide = () => setBroken(true);
  return (
    <span className="htp-demo" aria-hidden="true">
      <img src={`/demo/${id}-before.jpg`} alt="" loading="lazy" onError={hide} />
      <span className="htp-demo-arrow"><ArrowIcon /></span>
      <img src={`/demo/${id}-after.jpg`} alt="" loading="lazy" onError={hide} />
    </span>
  );
}

export function HomeToolPanel({
  active,
  onChangeCategory,
  onPickTool,
  onSpeak,
  getToken,
  onMicError,
  voiceDisabled = false,
  showVoice = false,
}: HomeToolPanelProps) {
  const { lang } = useLang();
  const tools = HOME_TOOLS[active];
  // Band flag wala tab list mein nahi dikhta.
  const categories = HOME_CATEGORIES.filter((cat) => cat.id !== "voice" || showVoice);

  return (
    <section className="htp" aria-label={t(lang, "toolsAria")}>
      {active === "voice" ? (
        <div className="htp-voice">
          <PushToTalkButton
            variant="orb"
            getToken={getToken ?? (() => Promise.resolve(null))}
            onTranscript={(text) => onSpeak?.(text)}
            onError={onMicError ?? (() => undefined)}
            disabled={voiceDisabled || !onSpeak}
          />
          <p className="htp-voice-hint">बोलिए, Sthamly अपने-आप काम कर देगा</p>
        </div>
      ) : (
      <div className="htp-grid" role="list">
        {tools.map((tool) => (
          <button
            key={tool.id}
            type="button"
            role="listitem"
            className="htp-card"
            onClick={() => onPickTool(tool)}
          >
            <span className="htp-card-main">
              <span className="htp-card-icon"><ToolIcon name={tool.icon} /></span>
              <span className="htp-card-title">{tool.title[lang]}</span>
              <span className="htp-card-hint">{tool.hint[lang]}</span>
            </span>
            <span className="htp-card-side">
              <DemoPair id={tool.id} />
              <span className="htp-credit"><BoltIcon />{CARD_CREDITS}</span>
            </span>
          </button>
        ))}
      </div>
      )}

      {active === "legal" && <p className="htp-disclaimer">{LEGAL_DISCLAIMER[lang]}</p>}

      <div className="htp-tabs" role="tablist" aria-label={t(lang, "categoriesAria")}>
        {categories.map((cat) => {
          const selected = cat.id === active;
          return (
            <button
              key={cat.id}
              type="button"
              role="tab"
              aria-selected={selected}
              className={selected ? "htp-tab htp-tab-active" : "htp-tab"}
              onClick={() => onChangeCategory(cat.id)}
            >
              {cat.label[lang]}
            </button>
          );
        })}
      </div>
    </section>
  );
}
