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
        <Ico d={ICON.pin} />
        <span>{pinned ? "अनपिन करें" : "पिन करें"}</span>
      </button>
      {p.isMember && hasText ? (
        <div className="chm-slot" role="none">
          <ShareChatControl conversationId={p.conversationId} getAccessToken={p.getAccessToken} rowIcon={<Ico d={ICON.share} />} rowLabel="शेयर करें" />
        </div>
      ) : null}
      <button type="button" role="menuitem" className="chm-item" onClick={() => { setDraft(p.title); setErr(""); setView("rename"); }}>
        <Ico d={ICON.edit} />
        <span>नाम बदलें</span>
      </button>
      <button type="button" role="menuitem" className="chm-item" onClick={() => setView("outline")}>
        <Ico d={ICON.list} />
        <span>सवालों की सूची</span>
      </button>
      {hasText ? (
        <button type="button" role="menuitem" className="chm-item" onClick={() => printHtml(chatToPrintHtml(p.title, p.messages))}>
          <Ico d={ICON.print} />
          <span>प्रिंट करें</span>
        </button>
      ) : null}
      {p.isMember ? (
        <button type="button" role="menuitem" className="chm-item" onClick={() => setView("project")}>
          <Ico d={ICON.folder} />
          <span>प्रोजेक्ट में जोड़ें</span>
        </button>
      ) : null}
      <button type="button" role="menuitem" className="chm-item" onClick={() => void addToHome()}>
        <Ico d={ICON.phone} />
        <span>{isInstalled() ? "होम स्क्रीन पर है" : "होम स्क्रीन पर जोड़ें"}</span>
      </button>
      {hasText ? (
        <div className="chm-slot" role="none">
          <ExportChatButton title={p.title} messages={p.messages} rowIcon={<Ico d={ICON.download} />} rowLabel="डाउनलोड करें" />
        </div>
      ) : null}
      <button type="button" role="menuitem" className="chm-item chm-danger" onClick={p.onDelete}>
        <Ico d={ICON.trash} />
        <span>हटाएँ</span>
      </button>
      {p.isMember ? (
        <Link to="/settings" role="menuitem" className="chm-item">
          <Ico d={ICON.gear} />
          <span>सेटिंग्स</span>
        </Link>
      ) : null}
      {homeNote ? <p className="chm-note">{homeNote}</p> : null}
    </div>
  );
}

const ICON = {
  pin: "M12 17v5M9 3h6l-1 6 3 3v2H7v-2l3-3-1-6z",
  share: "M4 12v7a1 1 0 001 1h14a1 1 0 001-1v-7M16 6l-4-4-4 4M12 2v13",
  edit: "M4 20h4L19 9l-4-4L4 16v4zM14 6l4 4",
  list: "M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01",
  print: "M6 9V2h12v7M6 18H4v-7h16v7h-2M6 14h12v8H6z",
  folder: "M3 6a2 2 0 012-2h4l2 2h8a2 2 0 012 2v10a2 2 0 01-2 2H5a2 2 0 01-2-2z",
  phone: "M7 2h10a1 1 0 011 1v18a1 1 0 01-1 1H7a1 1 0 01-1-1V3a1 1 0 011-1zM11 18h2",
  download: "M12 3v12M7 10l5 5 5-5M5 21h14",
  trash: "M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14",
  gear: "M12 15a3 3 0 100-6 3 3 0 000 6zM19.4 15a1.7 1.7 0 00.3 1.8l.1.1a2 2 0 11-2.8 2.8l-.1-.1a1.7 1.7 0 00-1.8-.3 1.7 1.7 0 00-1 1.5V21a2 2 0 11-4 0v-.1a1.7 1.7 0 00-1.1-1.5 1.7 1.7 0 00-1.8.3l-.1.1a2 2 0 11-2.8-2.8l.1-.1a1.7 1.7 0 00.3-1.8 1.7 1.7 0 00-1.5-1H3a2 2 0 110-4h.1a1.7 1.7 0 001.5-1.1 1.7 1.7 0 00-.3-1.8l-.1-.1a2 2 0 112.8-2.8l.1.1a1.7 1.7 0 001.8.3H9a1.7 1.7 0 001-1.5V3a2 2 0 114 0v.1a1.7 1.7 0 001 1.5 1.7 1.7 0 001.8-.3l.1-.1a2 2 0 112.8 2.8l-.1.1a1.7 1.7 0 00-.3 1.8V9a1.7 1.7 0 001.5 1H21a2 2 0 110 4h-.1a1.7 1.7 0 00-1.5 1z",
};

function Ico({ d }: { d: string }) {
  return (
    <svg className="chm-ico" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={d} />
    </svg>
  );
}

