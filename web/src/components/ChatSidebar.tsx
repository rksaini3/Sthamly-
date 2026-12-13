// Sthamly AI web: chat ki side bar, ChatGPT jaisi structure.
// Upar: brand, search, naya chat. Beech: pinned, phir date ke hisaab se baatein.
// Neeche: sirf ek profile card. Plan, bhasha, usage, settings, sahayata, feedback aur logout sab profile menu mein.
// Pin abhi is browser mein save hote hain (localStorage). Server par jaane ka kaam baad mein.
// Desktop par bayen taraf hamesha khuli. Mobile par overlay: bahar tap ya Esc se band.

import type { MessageSearchResult } from "../api/client";
import { useEffect, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { useFeatureOn } from "../lib/features";
import { feedbackHref, supportHref } from "../lib/support";
import type { ConversationSummary } from "../api/client";
import { LANGUAGE_OPTIONS, findLanguage } from "../lib/languages";
import { useLang } from "../lib/langContext";
import { t, type UiKey } from "../lib/uiText";
import { isNoiseChatTitle } from "../lib/chatNoise";
import { ChatRowMenu } from "./ChatRowMenu";
import "./ChatSidebar.css";
import "./ChatSidebarExtras.css";

export type HistoryState = "loading" | "on" | "off";

export interface ChatSidebarProps {
  open: boolean;
  onClose: () => void;
  isGuest: boolean;
  isMember: boolean;
  email: string | null;
  planName: string | null;
  historyState: HistoryState;
  conversations: ConversationSummary[];
  activeId: string | null;
  hasMore: boolean;
  busy: boolean;
  newChatDisabled: boolean;
  currentLang: string;
  onLanguage: (code: string) => void;
  onNewChat: () => void;
  onOpen: (id: string) => void;
  onDelete: (id: string) => void;
  onRenamed: (id: string, title: string) => void;
  getAccessToken: () => Promise<string | null>;
  onLoadMore: () => void;
  onSignOut: () => void;
  // Sab chats ke messages mein khojna (server). Sirf signed-in members ke liye.
  searchMessages?: (q: string, signal: AbortSignal) => Promise<MessageSearchResult[]>;
  // Desktop par sidebar ko sirf icon wali patti mein sikodna. Mobile par ye prop nahi chalta.
  collapsed?: boolean;
  onToggleCollapse?: () => void;
}

interface Group {
  label: string;
  items: ConversationSummary[];
}

const DAY_MS = 24 * 60 * 60 * 1000;
const PIN_KEY = "sthamly_pins";

// Pin ki ids is browser mein. Storage band ho to sirf is session mein rehte hain.
function readPins(): string[] {
  try {
    const raw = window.localStorage.getItem(PIN_KEY);
    if (raw === null) return [];
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === "string") : [];
  } catch {
    return [];
  }
}

function writePins(ids: string[]): void {
  try {
    window.localStorage.setItem(PIN_KEY, JSON.stringify(ids));
  } catch {
    // Storage nahi chal rahi: state is session mein already badal chuka hai.
  }
}

// Baatein: aaj, pichhle 7 din, pichhle 30 din, aur pehle (ChatGPT ki tarah).
export function groupConversations(
  list: ConversationSummary[],
  now: Date = new Date(),
): Group[] {
  const startToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const start7 = startToday - 7 * DAY_MS;
  const start30 = startToday - 30 * DAY_MS;

  const today: ConversationSummary[] = [];
  const week: ConversationSummary[] = [];
  const month: ConversationSummary[] = [];
  const older: ConversationSummary[] = [];

  for (const c of list) {
    const t = Date.parse(c.updated_at);
    if (Number.isNaN(t) || t < start30) older.push(c);
    else if (t >= startToday) today.push(c);
    else if (t >= start7) week.push(c);
    else month.push(c);
  }

  const groups: Group[] = [
    { label: "groupToday", items: today },
    { label: "groupWeek", items: week },
    { label: "groupMonth", items: month },
    { label: "groupOlder", items: older },
  ];
  return groups.filter((g) => g.items.length > 0);
}

function Icon({ children }: { children: ReactNode }) {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {children}
    </svg>
  );
}

export function ChatSidebar(p: ChatSidebarProps) {
  const { lang } = useLang();
  // Notebook aur gallery sabke liye chalu (flag hata diya gaya).
  const galleryOn = true;
  const qrOn = useFeatureOn("qr_refer");
  const notebookOn = true;
  const scheduleOn = useFeatureOn("schedule");
  const { open, onClose } = p;
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [menuOpen, setMenuOpen] = useState(false);
  const [langOpen, setLangOpen] = useState(false);
  const [pins, setPins] = useState<string[]>(() => readPins());
  // "Hi" jaisi chhoti chats chhupi rehti hain, jab tak user "छोटी चैट दिखाएँ" na dabaye.
  const [showShort, setShowShort] = useState(false);
  const [msgResults, setMsgResults] = useState<MessageSearchResult[]>([]);
  const [msgState, setMsgState] = useState<"idle" | "loading" | "error">("idle");

  // Messages mein khojna: 300ms ruk kar, aur naya shabd aate hi purana request radd.
  useEffect(() => {
    const term = query.trim();
    if (!p.searchMessages || !p.isMember || p.historyState !== "on" || term.length < 2) {
      setMsgResults([]);
      setMsgState("idle");
      return;
    }
    const ctrl = new AbortController();
    setMsgState("loading");
    const timer = window.setTimeout(() => {
      p.searchMessages!(term, ctrl.signal)
        .then((res) => {
          setMsgResults(res);
          setMsgState("idle");
        })
        .catch(() => {
          if (!ctrl.signal.aborted) setMsgState("error");
        });
    }, 300);
    return () => {
      window.clearTimeout(timer);
      ctrl.abort();
    };
    // p.searchMessages har render par naya banta hai; isliye sirf shabd aur mode par chalao.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query, p.isMember, p.historyState]);

  // Mobile par Esc dabane se band.
  useEffect(() => {
    if (!open) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  function closeMenu(): void {
    setMenuOpen(false);
    setLangOpen(false);
  }

  function togglePin(id: string): void {
    const next = pins.includes(id) ? pins.filter((x) => x !== id) : [id, ...pins];
    setPins(next);
    writePins(next);
  }

  const q = query.trim().toLowerCase();
  const visibleAll = showShort ? p.conversations : p.conversations.filter((c) => !isNoiseChatTitle(c.title));
  const hiddenShort = p.conversations.length - visibleAll.length;
  const matched = q.length > 0
    ? visibleAll.filter((c) => c.title.toLowerCase().includes(q))
    : visibleAll;

  // Pinned pehle, us ka order pin karne ke waqt wala. Jo pinned hain wo neeche ke groups mein nahi dikhte.
  const pinned: ConversationSummary[] = [];
  for (const id of pins) {
    const found = matched.find((c) => c.id === id);
    if (found) pinned.push(found);
  }
  const groups = groupConversations(matched.filter((c) => !pins.includes(c.id)));
  const nothingShown = pinned.length === 0 && groups.length === 0;

  const currentLabel = findLanguage(p.currentLang)?.label ?? "हिन्दी";
  const initial = p.email ? (Array.from(p.email)[0]?.toUpperCase() ?? "?") : "?";

  function renderItem(c: ConversationSummary) {
    const isActive = c.id === p.activeId;
    const pinOn = pins.includes(c.id);
    return (
      <li key={c.id} className={`cs-item${isActive ? " active" : ""}`}>
        <button
          type="button"
          className="cs-item-open"
          onClick={() => p.onOpen(c.id)}
          disabled={p.busy}
          aria-current={isActive ? "page" : undefined}
          title={c.title}
        >
          {c.title}
        </button>
        <ChatRowMenu
          lang={lang}
          conversationId={c.id}
          title={c.title}
          pinned={pinOn}
          busy={p.busy}
          getAccessToken={p.getAccessToken}
          onTogglePin={() => togglePin(c.id)}
          onRenamed={(title) => p.onRenamed(c.id, title)}
          onDelete={() => p.onDelete(c.id)}
        />
      </li>
    );
  }

  return (
    <>
      <div className={`cs-scrim${open ? " open" : ""}`} onClick={onClose} aria-hidden="true" />

      <aside
        className={`cs-root${open ? " open" : ""}${p.collapsed ? " cs-collapsed" : ""}`}
        aria-label={t(lang, "sidebarAria")}
      >
        {/* Upar: brand aur icons */}
        <div className="cs-head">
          <div className="cs-brand">
            <span className="cs-logo" aria-hidden="true">
              <img src="/brand-logo.png" alt="" className="cs-logo-img" width={26} height={26} />
            </span>
            <span>Sthamly</span>
          </div>
          <div className="cs-head-actions">
            {p.onToggleCollapse && (
              <button
                type="button"
                className="cs-icon-btn cs-desktop-only"
                onClick={p.onToggleCollapse}
                aria-label={p.collapsed ? (lang === "en" ? "Open sidebar" : "साइडबार खोलें") : (lang === "en" ? "Collapse sidebar" : "साइडबार छोटा करें")}
                aria-expanded={!p.collapsed}
                title={p.collapsed ? (lang === "en" ? "Open sidebar" : "साइडबार खोलें") : (lang === "en" ? "Collapse sidebar" : "साइडबार छोटा करें")}
              >
                <Icon>
                  <rect x="3" y="4" width="18" height="16" rx="3" />
                  <path d="M9 4v16" />
                </Icon>
              </button>
            )}
            <button
              type="button"
              className="cs-icon-btn"
              onClick={() => setSearchOpen((v) => !v)}
              aria-label={t(lang, "searchChatsAria")}
              aria-pressed={searchOpen}
              title={t(lang, "searchTitle")}
            >
              <Icon>
                <circle cx="11" cy="11" r="7" />
                <path d="M21 21l-4.3-4.3" />
              </Icon>
            </button>
            <button
              type="button"
              className="cs-icon-btn cs-mobile-only"
              onClick={onClose}
              aria-label={t(lang, "closeMenuAria")}
            >
              <Icon>
                <path d="M18 6 6 18M6 6l12 12" />
              </Icon>
            </button>
          </div>
        </div>

        {/* Naya chat, banane ka link, khoj */}
        <div className="cs-top">
          <Link to="/projects" className="cs-nav-btn" onClick={onClose}>
            <Icon>
              <path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
            </Icon>
            <span>{t(lang, "projects")}</span>
          </Link>

          {notebookOn && (
          <Link to="/notebook" className="cs-nav-btn" onClick={onClose}>
            <Icon>
              <path d="M4 19.5V5a2 2 0 0 1 2-2h13v16H6.5A2.5 2.5 0 0 0 4 19.5z" />
              <path d="M4 19.5A2.5 2.5 0 0 0 6.5 22H20" />
            </Icon>
            <span>{t(lang, "myNotebook")}</span>
          </Link>
          )}

          {galleryOn && (
          <Link to="/gallery" className="cs-nav-btn" onClick={onClose}>
            <Icon>
              <rect x="3" y="3" width="18" height="18" rx="3" />
              <circle cx="9" cy="9" r="2" />
              <path d="M21 15l-5-5L5 21" />
            </Icon>
            <span>{t(lang, "myGallery")}</span>
          </Link>
          )}

          <Link to="/plugins" className="cs-nav-btn" onClick={onClose}>
            <Icon>
              <rect x="4" y="4" width="6" height="6" rx="1" />
              <rect x="14" y="4" width="6" height="6" rx="1" />
              <rect x="4" y="14" width="6" height="6" rx="1" />
              <path d="M14 17h6M17 14v6" />
            </Icon>
            <span>{t(lang, "plugins")}</span>
          </Link>

          {scheduleOn && (
            <Link to="/schedule" className="cs-nav-btn" onClick={onClose}>
              <Icon>
                <rect x="3" y="4" width="18" height="18" rx="2" />
                <path d="M16 2v4M8 2v4M3 10h18" />
                <path d="M12 14v3l2 1" />
              </Icon>
              <span>{t(lang, "schedule")}</span>
            </Link>
          )}

          {searchOpen && (
            <input
              type="search"
              className="cs-search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t(lang, "searchChatsPh")}
              aria-label={t(lang, "searchChatsAria")}
              autoFocus
            />
          )}
        </div>

        {/* Beech: pinned, phir baatein */}
        <div className="cs-scroll">
          {p.isMember && p.historyState === "loading" && <p className="cs-note">{t(lang, "loading")}</p>}
          {p.isMember && p.historyState === "off" && (
            <p className="cs-note">{t(lang, "historyOff")}</p>
          )}
          {hiddenShort > 0 && q.length === 0 && (
            <button type="button" className="cs-note cs-show-short" onClick={() => setShowShort((v) => !v)}>
              {showShort ? t(lang, "hideShort") : t(lang, "showShort").replace("{n}", String(hiddenShort))}
            </button>
          )}
          {p.historyState === "on" && nothingShown && (
            <p className="cs-note">{q.length > 0 ? t(lang, "noChatsFound") : t(lang, "noChats")}</p>
          )}
          {p.isGuest && (
            <p className="cs-note">
              {t(lang, "guestHistoryNote")}
            </p>
          )}

          {query.trim().length >= 2 && p.searchMessages && p.isMember && (
            <section className="cs-group cs-msg-results" aria-label={lang === "en" ? "Found in messages" : "संदेशों में मिला"}>
              <p className="cs-group-label">{lang === "en" ? "Found in messages" : "संदेशों में मिला"}</p>
              {msgState === "loading" && <p className="cs-note">{lang === "en" ? "Searching…" : "खोज रहे हैं…"}</p>}
              {msgState === "error" && <p className="cs-note">{lang === "en" ? "Search failed. Please try again." : "खोज नहीं हो पाई। फिर कोशिश करें।"}</p>}
              {msgState === "idle" && msgResults.length === 0 && (
                <p className="cs-note">{lang === "en" ? "No messages found for this word." : "इस शब्द का कोई संदेश नहीं मिला।"}</p>
              )}
              {msgResults.length > 0 && (
                <ul className="cs-list">
                  {msgResults.map((r) => (
                    <li key={r.conversation_id} className="cs-item">
                      <button
                        type="button"
                        className="cs-item-open cs-msg-hit"
                        onClick={() => {
                          p.onOpen(r.conversation_id);
                          p.onClose();
                        }}
                        disabled={p.busy}
                        title={r.title}
                      >
                        <span className="cs-msg-title">{r.title}</span>
                        <span className="cs-msg-snippet">{r.snippet}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          )}
          {p.historyState === "on" && pinned.length > 0 && (
            <section className="cs-group" aria-label={t(lang, "pinnedAria")}>
              <p className="cs-label">{t(lang, "pinnedGroup")}</p>
              <ul className="cs-list">{pinned.map((c) => renderItem(c))}</ul>
            </section>
          )}

          {p.historyState === "on" &&
            groups.map((g) => (
              <section key={g.label} className="cs-group" aria-label={t(lang, g.label as UiKey)}>
                <p className="cs-label">{t(lang, g.label as UiKey)}</p>
                <ul className="cs-list">{g.items.map((c) => renderItem(c))}</ul>
              </section>
            ))}

          {p.historyState === "on" && p.hasMore && q.length === 0 && (
            <button type="button" className="cs-more" onClick={p.onLoadMore}>
              {t(lang, "showMore")}
            </button>
          )}
        </div>

        {/* Neeche: sirf profile. Baaki sab menu ke andar. */}
        <div className="cs-foot">
          <div className="cs-menu-wrap">
            {menuOpen && (
              <div className="cs-menu" role="menu" aria-label={t(lang, "profileMenuAria")}>
                <Link
                  to="/plans"
                  role="menuitem"
                  className="cs-menu-item"
                  onClick={() => {
                    closeMenu();
                    onClose();
                  }}
                >
                  <Icon>
                    <path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z" />
                  </Icon>
                  <span className="cs-menu-label">{t(lang, "plansTopup")}</span>
                  <span className="cs-menu-value">{p.planName ?? t(lang, "free")}</span>
                </Link>

                <button
                  type="button"
                  role="menuitem"
                  className="cs-menu-item"
                  onClick={() => setLangOpen((v) => !v)}
                  aria-expanded={langOpen}
                  aria-controls="cs-lang-list"
                >
                  <Icon>
                    <circle cx="12" cy="12" r="9" />
                    <path d="M3 12h18" />
                    <path d="M12 3c2.5 2.7 2.5 15.3 0 18M12 3c-2.5 2.7-2.5 15.3 0 18" />
                  </Icon>
                  <span className="cs-menu-label">{t(lang, "language")}</span>
                  <span className="cs-menu-value">{currentLabel}</span>
                </button>

                {langOpen && (
                  <ul id="cs-lang-list" className="cs-lang-list" role="listbox" aria-label={t(lang, "languageListAria")}>
                    {LANGUAGE_OPTIONS.map((o) => {
                      const selected = o.code === p.currentLang;
                      return (
                        <li key={o.code}>
                          <button
                            type="button"
                            role="option"
                            aria-selected={selected}
                            className={`cs-lang-item${selected ? " selected" : ""}`}
                            disabled={!o.supported}
                            onClick={() => {
                              p.onLanguage(o.code);
                              closeMenu();
                            }}
                          >
                            <span className="cs-lang-text">
                              <span className="cs-lang-name">{o.label}</span>
                              <span className="cs-lang-en">{o.english}</span>
                            </span>
                            {!o.supported && <span className="cs-soon">{t(lang, "soon")}</span>}
                            {selected && o.supported && <span className="cs-check" aria-hidden="true">✓</span>}
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )}

                {p.isMember && (
                  <Link
                    to="/usage"
                    role="menuitem"
                    className="cs-menu-item"
                    onClick={() => {
                      closeMenu();
                      onClose();
                    }}
                  >
                    <Icon>
                      <path d="M4 20V10M10 20V4M16 20v-7M22 20H2" />
                    </Icon>
                    <span className="cs-menu-label">{t(lang, "usage")}</span>
                  </Link>
                )}

                {p.isMember && (
                  <Link
                    to="/settings"
                    role="menuitem"
                    className="cs-menu-item"
                    onClick={() => {
                      closeMenu();
                      onClose();
                    }}
                  >
                    <Icon>
                      <circle cx="12" cy="12" r="3" />
                      <path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z" />
                    </Icon>
                    <span className="cs-menu-label">{t(lang, "settings")}</span>
                  </Link>
                )}

                <Link
                  to="/partner"
                  role="menuitem"
                  className="cs-menu-item"
                  onClick={() => {
                    closeMenu();
                    onClose();
                  }}
                >
                  <Icon>
                    <circle cx="12" cy="8" r="4" />
                    <path d="M4 21c1-4 4-6 8-6s7 2 8 6" />
                  </Icon>
                  <span className="cs-menu-label">{lang === "en" ? "Become a Sthamly Partner (join as expert)" : "Sthamly Partner बनें (Join as Expert)"}</span>
                </Link>

                {(() => {
                  const help = supportHref();
                  return help === null ? (
                    <button type="button" role="menuitem" className="cs-menu-item" disabled title={t(lang, "comingSoon")}>
                      <Icon>
                        <circle cx="12" cy="12" r="9" />
                        <path d="M9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.5V14" />
                        <path d="M12 17.5h.01" />
                      </Icon>
                      <span className="cs-menu-label">{t(lang, "help")}</span>
                      <span className="cs-soon">{t(lang, "soon")}</span>
                    </button>
                  ) : (
                    <a role="menuitem" className="cs-menu-item" href={help} target="_blank" rel="noreferrer" onClick={() => closeMenu()}>
                      <Icon>
                        <circle cx="12" cy="12" r="9" />
                        <path d="M9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.5V14" />
                        <path d="M12 17.5h.01" />
                      </Icon>
                      <span className="cs-menu-label">{t(lang, "help")}</span>
                    </a>
                  );
                })()}

                {(() => {
                  const feedback = feedbackHref();
                  return feedback === null ? (
                    <button type="button" role="menuitem" className="cs-menu-item" disabled title={t(lang, "comingSoon")}>
                      <Icon>
                        <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
                      </Icon>
                      <span className="cs-menu-label">{t(lang, "feedback")}</span>
                      <span className="cs-soon">{t(lang, "soon")}</span>
                    </button>
                  ) : (
                    <a role="menuitem" className="cs-menu-item" href={feedback} onClick={() => closeMenu()}>
                      <Icon>
                        <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
                      </Icon>
                      <span className="cs-menu-label">{t(lang, "feedback")}</span>
                    </a>
                  );
                })()}

                {p.isMember && qrOn && (
                  <Link
                    to="/qr"
                    role="menuitem"
                    className="cs-menu-item"
                    onClick={() => {
                      closeMenu();
                      onClose();
                    }}
                  >
                    <Icon>
                      <rect x="3" y="3" width="7" height="7" rx="1" />
                      <rect x="14" y="3" width="7" height="7" rx="1" />
                      <rect x="3" y="14" width="7" height="7" rx="1" />
                      <path d="M14 14h3v3h-3zM20 14v3M14 20h3M20 20h1" />
                    </Icon>
                    <span className="cs-menu-label">{t(lang, "qrReferral")}</span>
                  </Link>
                )}

                <div className="cs-menu-sep" aria-hidden="true" />

                {p.isMember ? (
                  <button
                    type="button"
                    role="menuitem"
                    className="cs-menu-item danger"
                    onClick={() => {
                      closeMenu();
                      p.onSignOut();
                    }}
                  >
                    <Icon>
                      <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                      <path d="M16 17l5-5-5-5" />
                      <path d="M21 12H9" />
                    </Icon>
                    <span className="cs-menu-label">{t(lang, "logout")}</span>
                  </button>
                ) : (
                  <Link
                    to="/login"
                    role="menuitem"
                    className="cs-menu-item"
                    onClick={() => {
                      closeMenu();
                      onClose();
                    }}
                  >
                    <span className="cs-menu-label">{t(lang, "login")}</span>
                  </Link>
                )}
              </div>
            )}

            <button
              type="button"
              className="cs-user-btn"
              onClick={() => {
                if (menuOpen) closeMenu();
                else setMenuOpen(true);
              }}
              aria-haspopup="menu"
              aria-expanded={menuOpen}
            >
              <span className="cs-avatar" aria-hidden="true">
                {p.isMember ? (
                  initial
                ) : (
                  <img src="/brand-logo.png" alt="" className="cs-avatar-img" width={32} height={32} />
                )}
              </span>
              <span className="cs-user-text">
                <span className="cs-email">{p.isMember ? (p.email ?? t(lang, "login")) : t(lang, "guest")}</span>
                <span className="cs-plan-name">{p.isMember ? (p.planName ?? t(lang, "free")) : t(lang, "login")}</span>
              </span>
              <span className="cs-chevron" aria-hidden="true">
                {menuOpen ? "⌄" : "⌃"}
              </span>
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}