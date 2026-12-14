// Sthamly web: chat ke top bar ke ⋯ menu ke andar ke action. Pin, share, naam badlna, outline, print,
// project, home screen par jodna, aur hatana. Har action wahi kaam karta hai jo sidebar ke menu mein hai.
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { renameConversation } from "../api/client";
import { chatToPrintHtml, printHtml, type ExportMessage } from "../lib/exportChat";
import { readPins, togglePinned } from "../lib/pins";
import { canPromptInstall, isInstalled, onInstallChange, promptInstall } from "../lib/install";
import { ExportChatButton } from "./ExportChatButton";
import { ProjectPicker } from "./ProjectPicker";
import { ShareChatControl } from "./ShareChatControl";
import "./ChatHeaderMenu.css";

interface OutlineItem {
  id: string;
  text: string;
}

interface ChatHeaderMenuProps {
  conversationId: string;
  title: string;
  isMember: boolean;
  messages: ExportMessage[];
  outline: OutlineItem[];
  currentProjectId: string | null;
  getAccessToken: () => Promise<string | null>;
  onRenamed: (title: string) => void;
  onDelete: () => void;
}

type View = "menu" | "rename" | "outline" | "project" | "home";

export function ChatHeaderMenu(p: ChatHeaderMenuProps) {
  const [view, setView] = useState<View>("menu");
  const [pinned, setPinned] = useState(() => readPins().includes(p.conversationId));
  const [draft, setDraft] = useState(p.title);
  const [err, setErr] = useState("");
  const [, setInstallTick] = useState(0);
  const [homeNote, setHomeNote] = useState("");

  useEffect(() => onInstallChange(() => setInstallTick((n) => n + 1)), []);

  const hasText = p.messages.length > 0;

  async function saveRename(): Promise<void> {
    const next = draft.trim();
    if (!next) {
      setErr("नाम खाली नहीं हो सकता।");
      return;
    }
    try {
      const token = await p.getAccessToken();
      if (!token) throw new Error("no token");
      await renameConversation(token, p.conversationId, next);
      p.onRenamed(next);
      setView("menu");
    } catch {
      setErr("नाम नहीं बदल पाया। फिर कोशिश करें।");
    }
  }

  function jumpTo(id: string): void {
    const el = document.getElementById(`msg-${id}`);
    if (el) el.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  async function addToHome(): Promise<void> {
    if (isInstalled()) {
      setHomeNote("ऐप पहले से होम स्क्रीन पर है।");
      return;
    }
    if (canPromptInstall()) {
      await promptInstall();
      return;
    }
    setView("home");
  }

  const ios = typeof navigator !== "undefined" && /iPhone|iPad|iPod/i.test(navigator.userAgent);

  if (view === "rename") {
    return (
      <div className="chm-sub">
        <label className="chm-label" htmlFor="chm-title">चैट का नाम</label>
        <input id="chm-title" className="chm-input" value={draft} onChange={(e) => setDraft(e.target.value)} maxLength={120} />
        {err ? <p className="chm-err" role="alert">{err}</p> : null}
        <div className="chm-row">
          <button type="button" className="chm-btn" onClick={() => setView("menu")}>रद्द करें</button>
          <button type="button" className="chm-btn chm-primary" onClick={() => void saveRename()}>सहेजें</button>
        </div>
      </div>
    );
  }

  if (view === "outline") {
    return (
      <div className="chm-sub">
        <button type="button" className="chm-back" onClick={() => setView("menu")}>← वापस</button>
        <p className="chm-label">आपके सवाल</p>
        {p.outline.length === 0 ? <p className="chm-note">अभी कोई सवाल नहीं है।</p> : null}
        <ul className="chm-outline">
          {p.outline.map((item) => (
            <li key={item.id}>
              <button type="button" className="chm-outline-item" onClick={() => jumpTo(item.id)}>
                {item.text.length > 70 ? `${item.text.slice(0, 70)}…` : item.text}
              </button>
            </li>
          ))}
        </ul>
      </div>
    );
  }

  if (view === "project") {
    return (
      <div className="chm-sub">
        <button type="button" className="chm-back" onClick={() => setView("menu")}>← वापस</button>
        <ProjectPicker conversationId={p.conversationId} currentProjectId={p.currentProjectId} getAccessToken={p.getAccessToken} />
      </div>
    );
  }

  if (view === "home") {
    return (
      <div className="chm-sub">
        <button type="button" className="chm-back" onClick={() => setView("menu")}>← वापस</button>
        <p className="chm-note">
          {ios
            ? "Safari में नीचे का Share बटन दबाएँ, फिर \"Add to Home Screen\" चुनें।"
            : "ब्राउज़र के ⋮ मेनू में \"ऐप इंस्टॉल करें\" या \"होम स्क्रीन पर जोड़ें\" चुनें।"}
        </p>
      </div>
    );
  }

  return (
    <div className="chm-list" role="menu">
      <button type="button" role="menuitem" className="chm-item" onClick={() => { setPinned(togglePinned(p.conversationId).includes(p.conversationId)); }}>
        {pinned ? "अनपिन करें" : "पिन करें"}
      </button>
      {p.isMember && hasText ? (
        <div className="chm-slot" role="none">
          <ShareChatControl conversationId={p.conversationId} getAccessToken={p.getAccessToken} />
        </div>
      ) : null}
      <button type="button" role="menuitem" className="chm-item" onClick={() => { setDraft(p.title); setErr(""); setView("rename"); }}>
        नाम बदलें
      </button>
      <button type="button" role="menuitem" className="chm-item" onClick={() => setView("outline")}>
        सवालों की सूची
      </button>
      {hasText ? (
        <button type="button" role="menuitem" className="chm-item" onClick={() => printHtml(chatToPrintHtml(p.title, p.messages))}>
          प्रिंट करें
        </button>
      ) : null}
      {p.isMember ? (
        <button type="button" role="menuitem" className="chm-item" onClick={() => setView("project")}>
          प्रोजेक्ट में जोड़ें
        </button>
      ) : null}
      <button type="button" role="menuitem" className="chm-item" onClick={() => void addToHome()}>
        {isInstalled() ? "होम स्क्रीन पर है" : "होम स्क्रीन पर जोड़ें"}
      </button>
      {hasText ? (
        <div className="chm-slot" role="none">
          <ExportChatButton title={p.title} messages={p.messages} />
        </div>
      ) : null}
      <button type="button" role="menuitem" className="chm-item chm-danger" onClick={p.onDelete}>
        हटाएँ
      </button>
      {p.isMember ? (
        <Link to="/settings" role="menuitem" className="chm-item">
          सेटिंग्स
        </Link>
      ) : null}
      {homeNote ? <p className="chm-note">{homeNote}</p> : null}
    </div>
  );
}
