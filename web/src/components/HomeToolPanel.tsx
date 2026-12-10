// Sthamly AI web: khula home. Beech mein rol ke sujhaav 2 x 2 cards mein dikhte hain.
// Composer ke ठीक ऊपर rol ke tabs: user ke chune hue rol + "+ रोल" (sheet khulti hai).
// "बोलकर" tab sirf tab dikhta hai jab showVoice = true (flag "voice" chalu ho).
// Legal tab par chhota disclaimer dikhta hai. Shabd bhasha ke hisaab se (useLang).

import { lazy, Suspense, useEffect, useState } from "react";
import { useAuth } from "../auth/AuthProvider";
import { SmartPromptBar } from "./SmartPromptBar";
const PushToTalkButton = lazy(() => import("../voice/PushToTalkButton").then((m) => ({ default: m.PushToTalkButton })));
import { useLang } from "../lib/langContext";
import { t } from "../lib/uiText";
import { HOME_CATEGORIES, HOME_TOOLS, type HomeCategory, type HomeCategoryId, type HomeIconName, type HomeTool } from "../lib/homeTools";
import type { PickableRole } from "../lib/prefs";
import { RolePicker } from "./RolePicker";
import "./HomeWorkspace.css";
import "./HomeToolPanel.css";
import "./HomeVoice.css";
import "./HomeFloat.css";

interface HomeToolPanelProps {
  // Dashboard chalu ho to yahan sirf rol ka pehla popup bachta hai (stage aur tabs dashboard dikhata hai).
  dashboardOn?: boolean;
  active: HomeCategoryId;
  onChangeCategory: (id: HomeCategoryId) => void;
  onPickTool: (tool: HomeTool) => void;
  onSendPrompt?: (text: string) => void;
  // "Bolkar" tab: bola hua text seedha bheja jaata hai (zero-prompt).
  onSpeak?: (text: string) => void;
  getToken?: () => Promise<string | null>;
  onMicError?: (message: string, code?: string) => void;
  voiceDisabled?: boolean;
  // "voice" flag chalu hai? Band ho to "बोलकर" tab nahi dikhega.
  showVoice?: boolean;
  // User ke chune hue rol (tabs ka kram yahi hai).
  roles: PickableRole[];
  onSaveRoles: (roles: PickableRole[]) => void;
}

// Har sujhaav ke saath chhota credit. Abhi sab par 2 credit.
const CARD_CREDITS = 2;

const LEGAL_DISCLAIMER = {
  hi: "यह सिर्फ़ जानकारी के लिए है, कानूनी सलाह नहीं। ज़रूरत हो तो वकील से मिलें।",
  hinglish: "Yeh sirf jaankari ke liye hai, kaanooni salaah nahi. Zaroorat ho to vakil se milein.",
  en: "For information only, not legal advice. Consult a lawyer if needed.",
} as const;

const GOVT_DISCLAIMER = {
  hi: "योजना और नियम बदलते रहते हैं। अंतिम जानकारी आधिकारिक सरकारी वेबसाइट पर जाँचें। Aadhaar, PAN, बैंक या OTP की जानकारी किसी को न दें।",
  hinglish: "Yojana aur niyam badalte rehte hain. Antim jaankari aadhikarik sarkari website par jaanchen. Aadhaar, PAN, bank ya OTP kisi ko na dein.",
  en: "Schemes and rules change. Confirm the final details on the official government website. Never share Aadhaar, PAN, bank details or OTP.",
} as const;

const ADD_ROLE = { hi: "+ एजेंट", hinglish: "+ Agent", en: "+ Categories" } as const;
const ADD_ROLE_ARIA = { hi: "श्रेणी चुनें", hinglish: "Shreni chunein", en: "Choose categories" } as const;

function ToolIcon({ name }: { name: HomeIconName }) {
  const common = { width: 16, height: 16, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, "aria-hidden": true };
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
    <svg width={11} height={11} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M13 2 3 14h9l-1 8 10-12h-9l1-8z" />
    </svg>
  );
}

// Home screen ki tagline: har bhasha mein English hi default hai.
const HOME_TAGLINE = "AI Help for Everyone. No Prompts Needed. Just Tap & Work.";

// Rol ka naam, bhasha ke hisaab se, tab par dikhne ke liye.
function greeting(cat: HomeCategory | undefined, lang: keyof typeof ADD_ROLE): string {
  if (!cat) return "";
  if (lang === "hi") return `${cat.label.hi} के लिए क्या करें?`;
  if (lang === "hinglish") return `${cat.label.hinglish} ke liye kya karein?`;
  return `What to do for ${cat.label.en}?`;
}

export function HomeToolPanel({
  dashboardOn = false,
  active,
  onChangeCategory,
  onPickTool,
  onSpeak,
  getToken,
  onMicError,
  voiceDisabled = false,
  showVoice = false,
  roles,
  onSaveRoles,
  onSendPrompt,
}: HomeToolPanelProps) {
  const { lang } = useLang();
  const { user } = useAuth();
  const [pickerOpen, setPickerOpen] = useState(false);
  // Onboarding ka popup ek hi rol chunne deta hai. "+ रोल" se 4 tak.
  const [pickerSingle, setPickerSingle] = useState(false);
  const tools = HOME_TOOLS[active];
  // छिपाएँ: कार्ड और शॉर्टकट बंद, सिर्फ़ श्रेणी की पट्टी रहे। पसंद फ़ोन पर याद रहती है।
  const [hidden, setHidden] = useState<boolean>(() => {
    try {
      return localStorage.getItem("sthamly.homeHidden") === "1";
    } catch {
      return false;
    }
  });
  function toggleHidden() {
    const next = !hidden;
    setHidden(next);
    try {
      localStorage.setItem("sthamly.homeHidden", next ? "1" : "0");
    } catch {
      // storage band ho to bhi chalta hai
    }
  }

  // Har user ko pehli baar (login ya signup ke baad) rol chunne ka popup dikhta hai. Ek baar band ya save hone par dobara nahi.
  const onboardKey = user ? `sthamly.rolesOnboarded.${user.id}` : null;
  useEffect(() => {
    if (onboardKey === null) return;
    try {
      if (localStorage.getItem(onboardKey) === null) {
        setPickerSingle(true);
        setPickerOpen(true);
      }
    } catch {
      // Storage na mile to popup nahi dikhta, par app chalta rehta hai.
    }
  }, [onboardKey]);

  function markOnboarded(): void {
    if (onboardKey === null) return;
    try {
      localStorage.setItem(onboardKey, "1");
    } catch {
      // ignore
    }
  }

  // Tabs ka kram: pehle "बोलकर" (agar chalu), phir user ke rol.
  const tabIds: HomeCategoryId[] = [...(showVoice ? (["voice"] as HomeCategoryId[]) : []), ...roles];
  const tabs = tabIds
    .map((id) => HOME_CATEGORIES.find((cat) => cat.id === id))
    .filter((cat): cat is HomeCategory => cat !== undefined);

  return (
    <section className="htp hf" aria-label={t(lang, "toolsAria")}>
      {active === "voice" ? (
        <div className="htp-voice">
          <Suspense fallback={null}>
            <PushToTalkButton
              variant="orb"
              getToken={getToken ?? (() => Promise.resolve(null))}
              onTranscript={(text) => onSpeak?.(text)}
              onError={onMicError ?? (() => undefined)}
              disabled={voiceDisabled || !onSpeak}
            />
          </Suspense>
          <p className="htp-voice-hint">बोलिए, Sthamly अपने-आप काम कर देगा</p>
        </div>
      ) : dashboardOn ? null : (
        <div className="hf-stage">
          <button type="button" className="hf-hide" aria-expanded={!hidden} onClick={toggleHidden}>
            {hidden ? "खोलें" : "छिपाएँ"}
          </button>
          <p className="hf-tagline">{HOME_TAGLINE}</p>
          <p className="hf-greet">{greeting(HOME_CATEGORIES.find((c) => c.id === active), lang)}</p>
          {!hidden && user && onSendPrompt && <SmartPromptBar key={active} userId={user.id} category={active} onSend={onSendPrompt} />}
          {!hidden && <div className="hf-grid">
            {tools.map((tool) => (
              <button
                key={tool.id}
                type="button"
                className="hf-card"
                onClick={() => onPickTool(tool)}
              >
                <span className="hf-card-icon"><ToolIcon name={tool.icon} /></span>
                <span className="hf-card-title">{tool.title[lang]}</span>
                <span className="hf-card-hint">{tool.hint[lang]}</span>
                <span className="hf-card-credit"><BoltIcon />{CARD_CREDITS}</span>
              </button>
            ))}
          </div>}
          {active === "legal" && <p className="htp-disclaimer">{LEGAL_DISCLAIMER[lang]}</p>}
          {active === "govt" && <p className="htp-disclaimer">{GOVT_DISCLAIMER[lang]}</p>}
        </div>
      )}

      {!dashboardOn && <div className="hf-tabbar">
        <div className="hf-tabs" role="tablist" aria-label={t(lang, "categoriesAria")}>
        {tabs.map((cat) => {
          const selected = cat.id === active;
          return (
            <button
              key={cat.id}
              type="button"
              role="tab"
              aria-selected={selected}
              className={selected ? "hf-tab hf-tab-active" : "hf-tab"}
              onClick={() => onChangeCategory(cat.id)}
            >
              {cat.label[lang]}
            </button>
          );
        })}
        </div>
          <button
            type="button"
            className="hf-tab hf-tab-add"
            aria-label={ADD_ROLE_ARIA[lang]}
            onClick={() => {
              setPickerSingle(false);
              setPickerOpen(true);
            }}
          >
            {ADD_ROLE[lang]}
          </button>
      </div>}

      {pickerOpen && (
        <RolePicker
          selected={pickerSingle ? [] : roles}
          single={pickerSingle}
          onClose={() => {
            markOnboarded();
            setPickerOpen(false);
          }}
          onSave={(next) => {
            markOnboarded();
            onSaveRoles(next);
            setPickerOpen(false);
          }}
        />
      )}
    </section>
  );
}
