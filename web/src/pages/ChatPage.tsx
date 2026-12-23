// Sthamly AI web: chat screen (Blueprint 3.0 section 6, 10; guest mode; creation link)
// Guest (login nahi): chat khuli hai, din ke limited messages, chat server par save nahi.
// Login user: history DB mein, conversation list, usage, mic (push-to-talk).
// Creation (image, slides, website, document) /create par hai. Yahan se link hai.
// Raw server ya provider error nahi dikhta, sirf Hindi message.

import { ChatHeaderMenu } from "../components/ChatHeaderMenu";
import { track, trackFirstQuestionOnce } from "../lib/analytics";
import { lazy, Suspense, useCallback, useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useAuth } from "../auth/AuthProvider";
import { GmailConfirmCard } from "../components/GmailConfirmCard";
import {
  ApiClientError,
  deleteConversation,
  getProfile,
  isLoginRequired,
  listConversations,
  listMemories,
  searchConversationMessages,
  listMessages,
  streamChat,
  updateProfile,
  type ChatTurn,

  type ConversationSummary,
  type ProfileResponse,
  type ProfileView,
  listCustomAgents,
} from "../api/client";
// Ye tab hi load hote hain jab zaroorat ho, taaki chat ka pehla bundle chhota rahe.
import { ErrorPanel } from "../components/ErrorPanel";
import { PartnerHome, type PartnerAction } from "../components/PartnerHome";
import { HomeTopBar } from "../components/HomeTopBar";
import { HomeToolPanel } from "../components/HomeToolPanel";
import { isDashboardRole, RoleDashboard } from "../components/RoleDashboard";
import { useLang } from "../lib/langContext";
import { isLangChoice } from "../lib/lang";
import { buildSendText, isOnboardDone, markOnboardDone } from "../lib/memoryOnboard";
import { t } from "../lib/uiText";
import { isDesktopLayout, readSidebarCollapsed, writeSidebarCollapsed } from "../lib/sidebarPref";
import type { HomeCategoryId, HomeTool } from "../lib/homeTools";
import { useFeatureOn } from "../lib/features";
import {
  autoRetryDelay,
  friendlyFromApi,
  friendlyFromMic,
  isNetworkError,
  type FriendlyError,
} from "../lib/friendlyError";
import { enqueue, readOutbox, removeFromOutbox } from "../lib/outbox";
import { applyPrefs, readPrefs, settleRoles, writePrefs, type PickableRole, type Prefs } from "../lib/prefs";
import {
} from "../lib/languages";
import { findMode, type ModeKey } from "../lib/modes";
import { applyChameleon } from "../lib/roleTheme";
import "../styles/roleTheme.css";
import { MessageActions } from "../components/MessageActions";
import { UserMessageMenu } from "../components/UserMessageMenu";
import { Markdown } from "../components/Markdown";
import { LongAnswerCard, isLongAnswer } from "../components/LongAnswerCard";
import { FormSubmitContext } from "../components/InlineForm";
import { ActionSendContext } from "../components/ActionButton";
import "../components/HomeCalm.css";
import "../components/MemoryOnboard.css";
import "../components/UserBubble.css";
const LiveSources = lazy(() => import("../components/LiveSources").then((m) => ({ default: m.LiveSources })));
const ChatSidebar = lazy(() => import("../components/ChatSidebar").then((m) => ({ default: m.ChatSidebar })));
import type { ComposerPlusHandle } from "../components/ComposerPlus";
const ImageViewer = lazy(() => import("../components/ImageViewer").then((m) => ({ default: m.ImageViewer })));
import { AiImageBlock, UserAttachment, type MessageAttachment } from "../components/ChatMedia";
import { editImageInChat, type ImageIntent } from "../api/imageChat";
import { askDocument } from "../api/documentChat";
import {
  fileToAttachment,
  imageToAttachment,
  type Attachment,
} from "../lib/attachment";
import { ChatComposer } from "../components/ChatComposer";
import { GenProgress } from "../components/GenProgress";
import { EngineNotes } from "../components/EngineNotes";

const ExpertSheet = lazy(() => import("../components/ExpertSheet").then((m) => ({ default: m.ExpertSheet })));
const VerifyExpertSheet = lazy(() =>
  import("../components/VerifyExpertSheet").then((m) => ({ default: m.VerifyExpertSheet })),
);
import { VerdictBadge } from "../components/VerdictBadge";
import { myTickets, type VerificationTicket } from "../api/verification";
import { ExpertRating } from "../components/ExpertRating";
import { createStreamPacer } from "../lib/streamPacer";
import { prefersEnterNewline } from "../lib/enterKey";

import {
  CONVERSATION_PAGE,
  HISTORY_LIMIT,
  MAX_INPUT_CHARS,
  GUEST_MESSAGES_PER_DAY,
  MODE_HINT,
  VISUAL_FOLLOWUP_RE,
  askFollowUps,
  imageFollowUps,
  isAbort,
  errorText,
  precedingUserText,
  readGuestCount,
  titleFrom,
  toDisplay,
  writeGuestCount,
  chipsFor,
  type DisplayMessage,
  type FollowUp,
} from "../lib/chatUtils";
export function ChatPage() {
  const { status, user, getAccessToken, signOut } = useAuth();

  // Chat screen par poora page fix rahe (viewport.css ka html.chat-lock). Warna input par tap karte hi
  // keyboard ke liye page khud scroll hota hai aur input jhatke se upar jaata hai (PWA mein dikhta hai).
  useEffect(() => {
    document.documentElement.classList.add("chat-lock");
    return () => document.documentElement.classList.remove("chat-lock");
  }, []);
  const navigate = useNavigate();
  const { conversationId: routeId } = useParams<{ conversationId: string }>();
  const activeId: string | null = routeId ?? null;

  const isGuest = status === "signed_out";
  const isMember = status === "signed_in";

  const [profile, setProfile] = useState<ProfileView | null>(null);
  const [plan, setPlan] = useState<ProfileResponse["plan"] | null>(null);
  const [conversations, setConversations] = useState<ConversationSummary[]>([]);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [messages, setMessages] = useState<DisplayMessage[]>([]);
  const [input, setInput] = useState("");
  // Pehli baar yaad rakhwane ka sawal: "ask" par banner dikhta hai, "off" par nahi.
  const [memOnboard, setMemOnboard] = useState<"off" | "ask">("off");
  // "एक्सपर्ट से जुड़ें" (⋮ menu) ke liye sawal. null ho to sheet band.
  const [expertQuestion, setExpertQuestion] = useState<string | null>(null);
  // ₹49 expert jaanch: kaun sa sawal aur jawab.
  const [verifyFor, setVerifyFor] = useState<{ question: string; answer: string } | null>(null);
  // User ke sab verification tickets: jawab ke neeche badge ise dekh kar dikhta hai.
  const [verifications, setVerifications] = useState<VerificationTicket[]>([]);
  const closeExpert = useCallback(() => setExpertQuestion(null), []);
  // Bhasha ka ek hi sach: langContext. Sidebar, Settings aur chat ki bhasha sab yahin se.
  const { lang: uiLang, choice: langChoice, setChoice, observe } = useLang();
  // Hindi / English: jo language chuni ho, wahi text. (Auto mein Hindi.)
  const tx = (hi: string, en: string): string => (uiLang === "en" ? en : hi);
  // "बोलकर" tab sirf tab dikhta hai jab 'voice' flag chalu ho.
  const voiceOn = useFeatureOn("voice");
  // Shuruaat mein akhri chuna hua rol khulta hai (yaad rehta hai).
  // Rol ke tabs hat chuke hain: home hamesha general hai (tutor sirf Settings ke mode se).
  const [homeCategory, setHomeCategory] = useState<HomeCategoryId>("general");
  // Chameleon: rol badalte hi accent rang badle.
  useEffect(() => {
    applyChameleon(homeCategory);
  }, [homeCategory]);
  const activeCategory: HomeCategoryId = homeCategory === "voice" && !voiceOn ? "general" : homeCategory;

  // Verification tickets load karo (login ke baad). Fail hone par chat chalti rehti hai.
  const loadVerifications = useCallback(async (): Promise<void> => {
    if (!user) return;
    try {
      const token = await getAccessToken();
      if (!token) return;
      const res = await myTickets(token);
      setVerifications(res.tickets);
    } catch {
      // Badge nahi dikhega, baaki chat theek hai.
    }
  }, [user, getAccessToken]);

  useEffect(() => {
    void loadVerifications();
  }, [loadVerifications]);

  function verificationFor(content: string): VerificationTicket | undefined {
    const wanted = content.trim();
    return verifications.find((t) => t.ai_answer.trim() === wanted);
  }
  const [sending, setSending] = useState(false);
  const [loadingMessages, setLoadingMessages] = useState(false);
  // Saaf error panel (friendlyError) aur purana chhota error. setError dono ko saaf karta hai.
  const [errorInfo, setErrorInfo] = useState<FriendlyError | null>(null);
  // Custom agent (agar chuna ho): is baatcheet ke sandeshon par uske nirdesh aur apps lagte hain.
  const [agentId, setAgentId] = useState<string | null>(null);
  // Agent ka naam: jawab ke upar dikhane ke liye (agent chuna ho tab).
  const [agentName, setAgentName] = useState<string | null>(null);
  useEffect(() => {
    if (agentId === null) {
      setAgentName(null);
      return;
    }
    let cancelled = false;
    void (async () => {
      try {
        const token = await getAccessToken();
        if (!token) return;
        const res = await listCustomAgents(token);
        const found = res.agents.find((a) => a.id === agentId);
        if (!cancelled) setAgentName(found?.name ?? null);
      } catch {
        // Naam na mile to bina naam ke jawab dikhta hai.
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [agentId, getAccessToken]);
  const [error, setErrorRaw] = useState<string | null>(null);
  function setError(value: string | null): void {
    setErrorInfo(null);
    setErrorRaw(value);
  }
  // Bada akshar aur partner mode: device par yaad rehta hai.
  const [prefs, setPrefs] = useState<Prefs>(() => readPrefs());
  const [sidebarOpen, setSidebarOpen] = useState(false);
  // Sidebar ka code pehli baar kholne par hi aata hai (mobile par drawer band rehta hai).
  // Desktop par sidebar shuru se dikhta hai, isliye wahan turant mount hota hai.
  const [sidebarMounted, setSidebarMounted] = useState(() => isDesktopLayout());
  // Desktop par sidebar icon-patti mein chhota ho sakta hai. Pasand device par yaad rehti hai.
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(() => readSidebarCollapsed());
  function toggleSidebarCollapsed(): void {
    const next = !sidebarCollapsed;
    setSidebarCollapsed(next);
    writeSidebarCollapsed(next);
  }
  const [guestUsed, setGuestUsed] = useState<number>(() => readGuestCount());
  // Profile dobara load karne ke liye: badalne par profile effect phir chalta hai.
  const [profileRetry, setProfileRetry] = useState(0);
  // Sidebar mein jo bhasha dikhti hai wahi chunav (auto ya khud chuni hui).
  const currentLang: string = langChoice;
  // Chat mode: Settings ka "ट्यूटर मोड" on ho to tutor, warna general.
  const [mode] = useState<ModeKey>(() => (readPrefs().tutorMode ? "tutor" : "general"));
  // Chat mein bhejne ke liye chuni hui tasveer ya PDF (composer ke chip mein dikhti hai).
  const [attachment, setAttachment] = useState<Attachment | null>(null);
  // Edit button se chuni tasveer ho to agla sandesh edit hoga.
  const [editNext, setEditNext] = useState(false);
  // Jo AI ki tasveer full-screen dekhi ja rahi hai.
  const [viewing, setViewing] = useState<{ src: string; alt: string } | null>(null);
  // Saved chat khuli, par usmein ek bhi sandesh nahi mila: saaf batana, khaali home jaisa nahi dikhana.
  const [convoEmpty, setConvoEmpty] = useState(false);

  // Chal rahi request ka controller. Stop, chat badalne aur screen band hone par abort hota hai.
  const abortRef = useRef<AbortController | null>(null);
  const composerPlusRef = useRef<ComposerPlusHandle | null>(null);
  // Credits khatm hone wala error ka sandesh: upgrade link ke liye.
  const [creditsError, setCreditsError] = useState<string | null>(null);
  // Photo card se khuli gallery: photo chunne par chat apne-aap shuru ho. Typing par ye band.
  const autoSendAfterPhotoRef = useRef(false);
  // Kaunsi conversation ke messages abhi loaded hain. Naya chat bante hi reload se bachne ke liye.
  const loadedIdRef = useRef<string | null>(null);
  const endRef = useRef<HTMLDivElement | null>(null);
  // Composer ka textarea: user ka sawal badalne ke liye usi par focus jaata hai.
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  // Aakhri bheja sawal (dobara bhejne ke liye), auto retry ki ginti, aur messages ka latest version.
  const lastSendRef = useRef<{ text: string; base: DisplayMessage[] } | null>(null);
  const retryCountRef = useRef(0);
  const messagesRef = useRef<DisplayMessage[]>(messages);
  messagesRef.current = messages;
  const flushRef = useRef<() => void>(() => undefined);
  flushRef.current = flushOutbox;

  // Prefs ko document par lagao aur yaad rakho.
  useEffect(() => {
    applyPrefs(prefs);
    writePrefs(prefs);
  }, [prefs]);

  // Saaf error par thodi der baad apne-aap dobara (sirf 503 / seva vyast jaisi dikkat par).
  useEffect(() => {
    if (errorInfo === null || !errorInfo.autoRetry) return;
    const delay = autoRetryDelay(retryCountRef.current);
    if (delay === null) return;
    const id = window.setTimeout(() => {
      retryCountRef.current += 1;
      handleRetry();
    }, delay);
    return () => window.clearTimeout(id);
  }, [errorInfo]);

  // Net wapas aaya ya login hone par: outbox ke sandesh jaate hain.
  useEffect(() => {
    const onOnline = (): void => flushRef.current();
    window.addEventListener("online", onOnline);
    return () => window.removeEventListener("online", onOnline);
  }, []);

  const guestLeft = Math.max(0, GUEST_MESSAGES_PER_DAY - guestUsed);
  const guestBlocked = isGuest && guestLeft === 0;
  // Funnel: guest ki din ki seema kab puri hui (har mount mein ek baar).
  const guestLimitTracked = useRef(false);
  useEffect(() => {
    if (guestBlocked && !guestLimitTracked.current) {
      guestLimitTracked.current = true;
      track("guest_limit_reached", { limit: GUEST_MESSAGES_PER_DAY });
    }
  }, [guestBlocked]);
  // Guest aur login user, dono turant bhej sakte hain. Profile ka intezaar nahi: server user ka context khud padhta hai.
  const ready = isGuest || isMember;
  // Login user ki profile aate hi outbox ka pehla sandesh (agar pehle se pada hai).
  useEffect(() => {
    if (ready && isMember) flushRef.current();
  }, [ready, isMember]);
  // Member ki memory on ho, ek bhi yaad na ho, aur ye sawal pehle na poocha gaya ho: tabhi banner.
  const memoryOn = isMember && profile !== null && profile.memory_enabled;
  useEffect(() => {
    if (!memoryOn || isOnboardDone()) {
      setMemOnboard("off");
      return;
    }
    const ctrl = new AbortController();
    void (async () => {
      try {
        const token = await getAccessToken();
        if (!token || ctrl.signal.aborted) return;
        const res = await listMemories(token);
        if (ctrl.signal.aborted) return;
        if (res.memories.length === 0 && !isOnboardDone()) setMemOnboard("ask");
      } catch {
        // Yaadein nahi mili to sawal nahi dikhana, chat chalti rahe.
      }
    })();
    return () => ctrl.abort();
  }, [memoryOn, getAccessToken]);
  // Profile abhi load ho rahi ho to bhi likhna aur bhejna chalta hai: sandesh outbox mein jaata hai, profile aate hi.
  const canSend =
    !guestBlocked && (input.trim().length > 0 || attachment !== null) && !sending;
  // "दोबारा बनाएँ" abhi sirf wahin, jahan chat server par save nahi hoti (guest, ya history band).
  // Saved chat mein dobara banane par purana jawab DB mein rehta, isliye wahan nahi dikhate.
  const canRegenerate =
    !sending && (isGuest || (isMember && profile !== null && !profile.history_enabled));

  // Login user ka token. Nahi hai to 'unauthenticated' (sirf member ke kaam ke liye).
  async function authToken(): Promise<string> {
    const token = await getAccessToken();
    if (!token) {
      throw new ApiClientError("unauthenticated", "पहले लॉग-इन करें।", false, null);
    }
    return token;
  }

  // Screen band hone par chalti request bhi band.
  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  // Guest ka din ka count storage se (guest mode mein aate hi).
  useEffect(() => {
    if (isGuest) setGuestUsed(readGuestCount());
  }, [isGuest]);

  // Login badle (login ya logout): pichhli screen ka chat saaf. Guest ki chat login par nahi jaati.
  useEffect(() => {
    abortRef.current?.abort();
    loadedIdRef.current = null;
    setMessages([]);
    setInput("");
    setError(null);
  }, [status, user?.id]);

  // Login user ka profile aur conversation list. Guest ke liye ye calls nahi hoti.
  useEffect(() => {
    if (!isMember) {
      setProfile(null);
      setPlan(null);
      setConversations([]);
      setNextCursor(null);
      return;
    }

    const ctrl = new AbortController();
    // Profile kabhi atakta hai aur koi error nahi aata: 12 second baad ruk kar saaf sandesh + dobara ka button.
    let timedOut = false;
    const timer = window.setTimeout(() => {
      timedOut = true;
      ctrl.abort();
    }, 12_000);

    (async () => {
      try {
        const token = await authToken();
        const res = await getProfile(token, ctrl.signal);
        window.clearTimeout(timer);
        if (ctrl.signal.aborted) return;
        setProfile(res.profile);
        setPlan(res.plan);

        if (res.profile.history_enabled) {
          const list = await listConversations(token, { limit: CONVERSATION_PAGE }, ctrl.signal);
          if (ctrl.signal.aborted) return;
          setConversations(list.conversations);
          setNextCursor(list.next_cursor);
        } else {
          setConversations([]);
          setNextCursor(null);
        }
      } catch (err) {
        window.clearTimeout(timer);
        if (isAbort(err)) {
          if (timedOut) setError(tx("प्रोफ़ाइल लोड नहीं हुई, नेटवर्क धीमा हो सकता है। फिर से कोशिश करें।", "Profile did not load, the network may be slow. Please try again."));
          return;
        }
        setError(errorText(err));
      }
    })();

    return () => {
      window.clearTimeout(timer);
      ctrl.abort();
    };
  }, [isMember, user?.id, profileRetry]);

  // Route badalne par messages load karna (sirf login user, history on ho to).
  useEffect(() => {
    if (status === "loading") return;

    abortRef.current?.abort();

    if (activeId === null) {
      loadedIdRef.current = null;
      setMessages([]);
      setLoadingMessages(false);
      setConvoEmpty(false);
      return;
    }

    // Guest ke paas saved conversation nahi hoti: /chat par bhejo.
    if (!isMember) {
      navigate("/chat", { replace: true });
      return;
    }

    if (profile === null) return;

    if (!profile.history_enabled) {
      navigate("/chat", { replace: true });
      return;
    }

    // Naya chat abhi bana ho to messages pehle se screen par hain, dobara load nahi karte.
    if (loadedIdRef.current === activeId) return;

    const ctrl = new AbortController();
    setLoadingMessages(true);
    setError(null);

    (async () => {
      try {
        const token = await authToken();
        const res = await listMessages(token, activeId, ctrl.signal);
        if (ctrl.signal.aborted) return;
        loadedIdRef.current = activeId;
        const shown = res.messages.filter((m) => m.role !== "system").map(toDisplay);
        setMessages(shown);
        setConvoEmpty(shown.length === 0);
      } catch (err) {
        if (isAbort(err)) return;
        setMessages([]);
        setError(errorText(err));
      } finally {
        if (!ctrl.signal.aborted) setLoadingMessages(false);
      }
    })();

    return () => ctrl.abort();
  }, [activeId, status, profile, navigate]);

  // Naye message par neeche scroll.
  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages]);

  function handleStop(): void {
    abortRef.current?.abort();
  }

  // Bhasha: login user ka profile mein save hota hai. Guest ki pasand is device par.
  // Abhi sirf hi, hinglish, en server par chalti hain; baaki sirf dikhti hain (sidebar mein 'जल्द').
  async function handleLanguage(code: string): Promise<void> {
    if (!isLangChoice(code)) return;
    setChoice(code);
    // Auto server par save nahi hota (wo har message se tay hota hai). Pakki bhasha profile mein bhi jaati hai.
    if (code === "auto" || !isMember) return;
    if (profile !== null && profile.language === code) return;
    try {
      const token = await authToken();
      const res = await updateProfile(token, { language: code });
      setProfile(res.profile);
    } catch (err) {
      setError(errorText(err));
    }
  }


  function handleNewChat(): void {
    abortRef.current?.abort();
    loadedIdRef.current = null;
    setMessages([]);
    setError(null);
    setInput("");
    setAgentId(null);
    setSidebarOpen(false);
    navigate("/chat");
  }

  function openConversation(id: string): void {
    setError(null);
    setSidebarOpen(false);
    navigate(`/chat/${id}`);
  }

  // Profile load fail ho to dobara koshish: error saaf karke effect ko phir chalaate hain.
  function handleRetryProfile(): void {
    setError(null);
    setProfileRetry((n) => n + 1);
  }

  // Mic ki dikkat: code ho to saaf panel (chitra wali madad bhi), warna seedha message.
  function handleMicError(message: string, code?: string): void {
    if (code === undefined) {
      setError(message);
      return;
    }
    setErrorInfo(friendlyFromMic(code));
    setErrorRaw(null);
  }

  // Dobara bhejna: aakhri sawal, usi jagah se.
  function handleRetry(): void {
    const last = lastSendRef.current;
    if (last === null || sending) return;
    void handleSend({ text: last.text, base: last.base });
  }

  // Outbox ka pehla sandesh bhejta hai. Ek baar mein ek. Net na ho to kuch nahi karta.
  function flushOutbox(): void {
    if (!isMember || !ready || sending || guestBlocked) return;
    if (typeof navigator !== "undefined" && navigator.onLine === false) return;
    const [first] = readOutbox();
    if (first === undefined) return;
    removeFromOutbox(first.id);
    // Net ke waqt wala bubble hata do: handleSend naya banayega (dobara nahi dikhega).
    const base = [...messagesRef.current];
    for (let i = base.length - 1; i >= 0; i -= 1) {
      const m = base[i];
      if (m !== undefined && m.role === "user" && m.content === first.text) {
        base.splice(i, 1);
        // Us sandesh ka pending placeholder bhi hatao, warna naya jawab ke saath dobara dikhega.
        const next = base[i];
        if (next !== undefined && next.role === "assistant" && next.pending === true && next.content === "") {
          base.splice(i, 1);
        }
        break;
      }
    }
    void handleSend({ text: first.text, base });
  }

  // Partner ke card: sawal composer mein bharta hai, partner khud badal kar bhejta hai.
  function handlePartnerAction(_action: PartnerAction, prefill: string): void {
    if (prefill.length > 0) setInput(prefill);
    textareaRef.current?.focus();
  }

  // Mic se mila text input mein jaata hai, user dekh kar bheje.
  // Card dabane par uska shuruaati text input mein aata hai (bhasha ke hisaab se), user use badal sakta hai.
  function handlePickTool(tool: HomeTool): void {
    if (tool.route) {
      navigate(tool.route);
      return;
    }
    const text = (tool.prompt[uiLang] ?? "").trim();
    // Tasveer wala card: seedha gallery khulti hai. Photo chunte hi chat apne-aap shuru hoti hai.
    if (tool.photo && isMember) {
      autoSendAfterPhotoRef.current = true;
      composerPlusRef.current?.openPhoto();
      return;
    }
    // Prompt ":" par khatam ho (topic ya sawal bharna baaki): input box mein rakho, user apna topic jodkar bheje.
    // Poora prompt ho to seedha chat mein bhejo.
    if (text.length > 0 && /[:：]\s*$/.test(text)) {
      setInput(text.endsWith(" ") ? text : `${text} `);
      requestAnimationFrame(() => {
        const el = textareaRef.current;
        if (!el) return;
        el.focus();
        const end = el.value.length;
        el.setSelectionRange(end, end);
      });
      return;
    }
    if (text.length > 0) {
      void handleSend({ text, base: messages });
      return;
    }
    requestAnimationFrame(() => textareaRef.current?.focus());
  }

  // Photo card se aayi photo chuni gayi: prompt ke saath apne-aap bhejo (state taaza ho, isliye effect mein).
  useEffect(() => {
    if (!autoSendAfterPhotoRef.current || attachment === null) return;
    autoSendAfterPhotoRef.current = false;
    void handleSend();
    // handleSend har render par nayi banti hai; yahan sirf attachment badalne par chalna hai.
  }, [attachment]);

  // Bol kar bheja gaya sandesh: input mein daal kar effect se bhejte hain (taaki handleSend ko naya input mile).
  const [voiceSendTick, setVoiceSendTick] = useState(0);
  const voiceAutoSendRef = useRef(false);
  useEffect(() => {
    if (!voiceAutoSendRef.current) return;
    voiceAutoSendRef.current = false;
    void handleSend();
    // Bolne ka poora text bhej diya: input box turant khaali, taaki wahi text dobara na dikhe.
    setInput("");
    // handleSend har render par naya banta hai; sirf tick badalne par chalana hai.
  }, [voiceSendTick]);
  function handleVoiceAutoSend(text: string): void {
    setInput(text);
    voiceAutoSendRef.current = true;
    setVoiceSendTick((n) => n + 1);
  }

  function handleTranscript(text: string): void {
    setInput((prev) => (prev.trim().length > 0 ? `${prev.trim()} ${text}` : text));
  }

  // Chuni hui file (phone ki photo, camera ya PDF). Login zaroori.
  async function handleFile(file: File): Promise<void> {
    if (!isMember) {
      setError(tx("तस्वीर या PDF भेजने के लिए लॉग-इन करें।", "Log in to send a photo or PDF."));
      return;
    }
    try {
      const next = await fileToAttachment(file);
      setError(null);
      setAttachment((prev) => {
        if (prev?.kind === "image") URL.revokeObjectURL(prev.previewUrl);
        return next;
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : tx("फ़ाइल नहीं खुल सकी।", "The file could not be opened."));
    }
  }

  // Chip se hatana: tasveer ka preview URL bhi saaf, aur edit mode bhi band.
  function clearAttachment(): void {
    setEditNext(false);
    setAttachment((prev) => {
      if (prev?.kind === "image") URL.revokeObjectURL(prev.previewUrl);
      return null;
    });
  }

  // Tasveer ya PDF AI ko bhejte hain. Jawab chat mein aata hai: tasveer ya text.
  // Galti par sandesh hatte hain, aur cheez wapas aati hai, taaki user dobara bhej sake.
  async function sendAttachment(opts: {
    label: string;
    prompt: string;
    att: Attachment;
    restoreText: string;
    intent?: ImageIntent;
  }): Promise<void> {
    const { att } = opts;
    // Edit button se chuni tasveer ho to "edit"; warna tasveer ke liye "auto" (server prompt padh kar tay karega).
    const intent: ImageIntent =
      opts.intent ?? (editNext ? "edit" : att.kind === "image" ? "auto" : "ask");
    const typed = opts.prompt.trim();
    const label =
      opts.label.trim().length > 0
        ? opts.label.trim()
        : intent === "edit"
          ? "इस तस्वीर को बेहतर बनाओ"
          : att.kind === "image"
            ? "इस तस्वीर के बारे में बताओ"
            : "इस PDF का सारांश दो";
    const text = typed.length > 0 ? typed : label;
    // Mode ki hint sirf PDF aur edit ke liye; tasveer ke sawal mein seedha wahi sawal jaata hai.
    const prompt = att.kind === "pdf" || intent === "edit" ? `${MODE_HINT[mode]}${text}` : text;

    // Sirf dikhane ke liye: user ko pata rahe ki tasveer ban rahi hai ya jawab likha ja raha hai.
    const IMAGE_WORDS =
      /बनाओ|बना\s*दो|बना\s*दे|बदल|एडिट|edit|बैकग्राउंड|background|हटाओ|हटा\s*दो|remove|सफ़ेद|सफेद|generate|make|इमेज\s*बना|बेहतर|सुधार/i;
    const drawing =
      intent === "edit" || intent === "remove_bg" || (intent === "auto" && IMAGE_WORDS.test(text));
    const status =
      att.kind === "pdf"
        ? "PDF पढ़ी जा रही है…"
        : drawing
          ? "तस्वीर बन रही है… इसमें कुछ सेकंड लग सकते हैं।"
          : "जवाब लिखा जा रहा है…";

    const userKey = crypto.randomUUID();
    const assistantKey = crypto.randomUUID();
    const shown: MessageAttachment =
      att.kind === "image"
        ? { kind: "image", name: att.name, previewUrl: att.previewUrl }
        : { kind: "pdf", name: att.name };

    setInput("");
    setAttachment(null);
    setEditNext(false);
    setError(null);
    setSending(true);
    setMessages((prev) => [
      ...prev,
      { key: userKey, role: "user", content: label, attachment: shown },
      {
        key: assistantKey,
        role: "assistant",
        content: "",
        pending: true,
        status,
        startedAt: Date.now(),
        estimateMs: drawing ? 40_000 : att.kind === "pdf" ? 30_000 : 15_000,
      },
    ]);

    // Stop dabane par ye controller request ko rokta hai (abortRef se handleStop yahi band karta hai).
    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const token = await authToken();
      if (att.kind === "image") {
        const res = await editImageInChat(token, {
          imageDataUrl: att.dataUrl,
          prompt,
          intent,
          signal: controller.signal,
        });
        const nextSrc = res.download_url ?? null;
        setMessages((prev) =>
          prev.map((m) =>
            m.key === assistantKey
              ? {
                  ...m,
                  pending: false,
                  content: res.text ?? "",
                  image: nextSrc ?? undefined,
                  followUps: nextSrc ? imageFollowUps(nextSrc) : askFollowUps(att.dataUrl),
                }
              : m,
          ),
        );
      } else {
        const res = await askDocument(token, {
          pdfDataUrl: att.dataUrl,
          prompt,
          signal: controller.signal,
        });
        setMessages((prev) =>
          prev.map((m) => (m.key === assistantKey ? { ...m, pending: false, content: res.text } : m)),
        );
      }
    } catch (err) {
      if (isAbort(err)) {
        // User ne roka: sandesh aur cheez dono wapas, taaki wo dobara bhej sake. Error nahi dikhana.
        setMessages((prev) => prev.filter((m) => m.key !== userKey && m.key !== assistantKey));
        setInput(opts.restoreText);
        setAttachment((prev) => prev ?? att);
        return;
      }
      const msg = errorText(err);
      if (att.kind === "image" && !(err instanceof ApiClientError && err.code === "credits_exhausted")) {
        // Tasveer: upar banner nahi, chat mein hi saaf jawab + dobara banane ka button. Sandesh aur tasveer dono rahte hain.
        setMessages((prev) =>
          prev.map((m) =>
            m.key === assistantKey
              ? {
                  ...m,
                  pending: false,
                  content: "इस बार तस्वीर नहीं बन पाई। नीचे से दोबारा कोशिश करें।",
                  followUps: [{ label: "फिर से कोशिश करें", text: typed, intent, src: att.dataUrl }],
                }
              : m,
          ),
        );
        return;
      }
      setError(msg);
      // Credits khatm: upgrade ka link sirf isi error par dikhe (kisi aur error par nahi).
      setCreditsError(err instanceof ApiClientError && err.code === "credits_exhausted" ? msg : null);
      setMessages((prev) => prev.filter((m) => m.key !== userKey && m.key !== assistantKey));
      setInput(opts.restoreText);
      setAttachment((prev) => prev ?? att);
    } finally {
      if (abortRef.current === controller) abortRef.current = null;
      setSending(false);
    }
  }

  // AI ki bani tasveer ko agle sandesh ke liye chunna: user prompt likhega, AI phir badlega.
  async function pickForEdit(src: string): Promise<void> {
    setError(null);
    try {
      const next = await imageToAttachment(src, "Sthamly-tasveer.jpg");
      setAttachment((prev) => {
        if (prev?.kind === "image") URL.revokeObjectURL(prev.previewUrl);
        return next;
      });
      // Agla sandesh edit hoga.
      setEditNext(true);
      textareaRef.current?.focus();
    } catch {
      setError(tx("यह तस्वीर अभी नहीं खुल पा रही। डाउनलोड करके फिर से चुनें।", "This photo cannot be opened right now. Download it and choose again."));
    }
  }

  // Ek tap mein background hatana.
  async function removeBackgroundFrom(src: string): Promise<void> {
    if (sending) return;
    setError(null);
    try {
      const next = await imageToAttachment(src, "Sthamly-tasveer.jpg");
      await sendAttachment({
        label: "बैकग्राउंड हटाओ",
        prompt:
          "इस तस्वीर का बैकग्राउंड हटाओ। मुख्य विषय को जैसा है वैसा रखें, और बैकग्राउंड को साफ़ सफ़ेद कर दो।",
        att: next,
        restoreText: "",
        intent: "remove_bg",
      });
    } catch {
      setError(tx("यह तस्वीर अभी नहीं खुल पा रही। डाउनलोड करके फिर से चुनें।", "This photo cannot be opened right now. Download it and choose again."));
    }
  }

  // Tasveer ke jawab ke neeche ke suggestion: chuni tasveer par wahi kaam, bina input ko chhuye.
  async function runFollowUp(f: FollowUp): Promise<void> {
    if (sending) return;
    setError(null);
    try {
      const next = await imageToAttachment(f.src, "Sthamly-tasveer.jpg");
      await sendAttachment({ label: f.label, prompt: f.text, att: next, restoreText: "", intent: f.intent });
    } catch {
      setError(tx("यह तस्वीर अभी नहीं खुल पा रही। डाउनलोड करके फिर से चुनें।", "This photo cannot be opened right now. Download it and choose again."));
    }
  }

  function openImage(src: string): void {
    setViewing({ src, alt: "बनाई गई तस्वीर" });
  }

  // override: dobara banane ke liye (text + wahan tak ke messages). Na ho to input se bhejte hain.
  async function handleSend(override?: { text: string; base: DisplayMessage[]; formSubmit?: boolean; agentId?: string | null }): Promise<void> {
    // Chuni hui tasveer ya PDF ho to wahi AI ko jaati hai (text ke saath, ya bina text ke).
    const pending = override === undefined ? attachment : null;
    if (pending !== null) {
      if (sending || !ready || guestBlocked) return;
      await sendAttachment({
        label: input,
        prompt: input,
        att: pending,
        restoreText: input,
      });
      return;
    }

    const text = (override ? override.text : input).trim();
    if (!text || sending || guestBlocked) return;
    track("chat_question", { has_image: attachment !== null ? 1 : 0 });
    trackFirstQuestionOnce();
    // Tasveer ke baad ka badlaav wala sandesh (bina nayi tasveer ke): pichli tasveer par hi kaam, jaise chat mein.
    const lastImage = override === undefined && ready
      ? [...messagesRef.current].reverse().find((m) => m.role === "assistant" && m.image)?.image
      : undefined;
    if (lastImage && VISUAL_FOLLOWUP_RE.test(text)) {
      setError(null);
      try {
        const next = await imageToAttachment(lastImage, "Sthamly-tasveer.jpg");
        await sendAttachment({ label: text, prompt: text, att: next, restoreText: text, intent: "auto" });
      } catch {
        setError(tx("यह तस्वीर अभी नहीं खुल पा रही। डाउनलोड करके फिर से चुनें।", "This photo cannot be opened right now. Download it and choose again."));
      }
      return;
    }

    // Profile abhi nahi aayi (login user): sandesh outbox mein rakho, input turant khaali. Profile aate hi apne-aap jaayega.
    if (!ready && override === undefined) {
      if (text.length > MAX_INPUT_CHARS) {
        setError(tx(`संदेश ${MAX_INPUT_CHARS} अक्षर से ज़्यादा नहीं हो सकता।`, `A message cannot be longer than ${MAX_INPUT_CHARS} characters.`));
        return;
      }
      // Profile load hi nahi hui (error aaya): outbox mein rakhne se sandesh atak jaata hai.
      // Text input mein wapas rakho aur saaf bataao, taaki user ka sawal gayab na lage.
      if (errorInfo !== null) {
        setError(tx("प्रोफ़ाइल लोड नहीं हुई, इसलिए संदेश नहीं भेजा गया। ऊपर से फिर कोशिश करें।", "Profile did not load, so the message was not sent. Please try again."));
        return;
      }
      enqueue({ text, conversationId: activeId, mode });
      // Sawal aur ek saaf status line turant dikhe; flushOutbox dono ko hata kar asli bubble banata hai.
      setMessages((prev) => [
        ...prev,
        { key: crypto.randomUUID(), role: "user", content: text },
        {
          key: crypto.randomUUID(),
          role: "assistant",
          content: "",
          pending: true,
          status: tx("प्रोफ़ाइल लोड हो रही है… जवाब अपने-आप आएगा।", "Loading profile… the reply will come automatically."),
        },
      ]);
      setInput("");
      return;
    }

    if (text.length > MAX_INPUT_CHARS) {
      setError(tx(`संदेश ${MAX_INPUT_CHARS} अक्षर से ज़्यादा नहीं हो सकता।`, `A message cannot be longer than ${MAX_INPUT_CHARS} characters.`));
      return;
    }

    // Yaad rakhwane ka sawal chal raha ho to ye pehla sandesh "याद रखो:" ke saath server ko jaata hai.
    // Chat mein wahi likha dikhta hai jo user ne likha. Sawal ek baar hi poocha jaata hai.
    const onboardingActive = override === undefined && memOnboard === "ask";
    const sendText = buildSendText(text, onboardingActive);
    if (onboardingActive) {
      markOnboardDone();
      setMemOnboard("off");
    }

    const userKey = crypto.randomUUID();
    const assistantKey = crypto.randomUUID();
    const source: DisplayMessage[] = override ? override.base : messages;
    // Naya sawal bheja to auto retry ginti reset; dobara bhejna (override) mein nahi.
    if (!override) retryCountRef.current = 0;
    lastSendRef.current = { text, base: source };

    // Pichhli baatein bhejni hain? Guest ke liye hamesha (server yaad nahi rakhta).
    // Login user ke liye sirf tab jab history band ho (warna server DB se leta hai).
    const sendHistory = isGuest || (isMember && profile !== null && !profile.history_enabled);
    const priorTurns: ChatTurn[] = source
      .filter((m) => !m.pending && m.content.length > 0)
      .slice(-HISTORY_LIMIT)
      .map((m) => ({ role: m.role, content: m.content }));

    const controller = new AbortController();
    abortRef.current = controller;
    if (!override) setInput("");
    setError(null);
    setSending(true);
    setMessages((prev) => [
      ...(override ? override.base : prev),
      { key: userKey, role: "user", content: text },
      { key: assistantKey, role: "assistant", content: "", pending: true },
    ]);

    // Guest ka count server ki tarah request aate hi badhta hai.
    if (isGuest) {
      const next = guestUsed + 1;
      setGuestUsed(next);
      writeGuestCount(next);
    }

    let newId: string | null = null;

    // Jawab shabd-dar-shabd dikhe, provider ke bade tukdon ki jagah. Khatam/ruka par bacha hua sab turant.
    let statusCleared = false;
    const pacer = createStreamPacer((chunk) => {
      setMessages((prev) =>
        prev.map((m) => (m.key === assistantKey ? { ...m, content: m.content + chunk } : m)),
      );
    });

    try {
      const token = isGuest ? null : await authToken();
      const result = await streamChat(
        token,
        {
          message: sendText,
          conversationId: isGuest ? null : activeId,
          history: sendHistory ? priorTurns : undefined,
          idempotencyKey: crypto.randomUUID(),
          mode,
          language: observe(text),
          skipPlan: override?.formSubmit === true,
          agentId: override?.agentId ?? agentId,
        },
        {
          onStatus: (stage) => {
            // Stage ki line pending bubble mein dikhti hai; pehle akshar aate hi hat jaati hai.
            const label =
              stage === "searching"
                ? tx("ताज़ा जानकारी खोज रहा है…", "Searching for fresh information…")
                : tx("सोच रहा है…", "Thinking…");
            setMessages((prev) =>
              prev.map((m) => (m.key === assistantKey ? { ...m, status: label } : m)),
            );
          },
          onDelta: (chunk) => {
            if (!statusCleared) {
              statusCleared = true;
              setMessages((prev) =>
                prev.map((m) => (m.key === assistantKey && m.status !== undefined ? { ...m, status: undefined } : m)),
              );
            }
            pacer.push(chunk);
          },
          onDone: () => undefined,
          onConfirm: (req) => {
            setMessages((prev) =>
              prev.map((m) =>
                m.key === assistantKey ? { ...m, confirm: req, confirmState: "pending" } : m,
              ),
            );
          },
          onLive: (info) => {
            setMessages((prev) =>
              prev.map((m) =>
                m.key === assistantKey
                  ? { ...m, liveRequested: true, liveFound: info.found, sources: info.sources }
                  : m,
              ),
            );
          },
        },
        controller.signal,
      );

      newId = result.conversationId;
      // Chips poore jawab se banein: pehle bacha hua shabd-dar-shabd dikhne do.
      await pacer.drain();
      setMessages((prev) =>
        prev.map((m) =>
          m.key === assistantKey
            ? { ...m, pending: false, nextChips: m.confirm === undefined ? chipsFor(m.content) : undefined }
            : m,
        ),
      );
    } catch (err) {
      if (isAbort(err)) {
        // User ne roka: jitna jawab aaya woh rakhte hain, saath mein note.
        setMessages((prev) =>
          prev.map((m) =>
            m.key === assistantKey ? { ...m, pending: false, stopped: true } : m,
          ),
        );
      } else if (isGuest && isLoginRequired(err)) {
        // Server ne guest ki limit rok di: counter bhi limit par, card dikhega, bubbles hatao.
        setGuestUsed(GUEST_MESSAGES_PER_DAY);
        writeGuestCount(GUEST_MESSAGES_PER_DAY);
        setMessages((prev) => prev.filter((m) => m.key !== userKey && m.key !== assistantKey));
      } else {
        // Error: khaali jawab hata do, sawal input mein wapas, taaki dobara bhej sake.
        // Dobara banane mein input ko nahi chhedte, user ka likha draft bachta hai.
        // Net nahi: sawal outbox mein surakshit, bubble dikhta rahe; jud te hi apne-aap jaayega.
        const queued = isMember && isNetworkError(err);
        if (queued) {
          enqueue({ text, conversationId: activeId, mode });
        } else if (!override) {
          setInput(text);
        }
        setErrorInfo(friendlyFromApi(err));
        setErrorRaw(null);
        setMessages((prev) =>
          prev.flatMap((m) => {
            if (m.key === userKey) return queued ? [m] : [];
            if (m.key !== assistantKey) return [m];
            if (m.content.length === 0) return [];
            return [{ ...m, pending: false }];
          }),
        );
      }
    } finally {
      pacer.flush();
      if (abortRef.current === controller) abortRef.current = null;
      setSending(false);
    }
    // Login user ka naya chat: list mein sabse upar, URL mein id. Messages pehle se screen par hain.
    if (isMember && newId !== null) {
      const id: string = newId;
      const now = new Date().toISOString();
      if (activeId === null) {
        loadedIdRef.current = id;
        setConversations((prev) => [
          { id, title: titleFrom(text), created_at: now, updated_at: now },
          ...prev,
        ]);
        navigate(`/chat/${id}`, { replace: true });
      } else {
        setConversations((prev) => {
          const found = prev.find((c) => c.id === id);
          if (!found) return prev;
          return [{ ...found, updated_at: now }, ...prev.filter((c) => c.id !== id)];
        });
      }
    }
  }

  async function handleLoadMore(): Promise<void> {
    if (!nextCursor) return;
    try {
      const token = await authToken();
      const res = await listConversations(token, {
        limit: CONVERSATION_PAGE,
        before: nextCursor,
      });
      setConversations((prev) => [...prev, ...res.conversations]);
      setNextCursor(res.next_cursor);
    } catch (err) {
      setError(errorText(err));
    }
  }

  async function handleDelete(id: string): Promise<void> {
    if (sending) return;
    if (!window.confirm(tx("यह बातचीत हमेशा के लिए हट जाएगी। क्या आप सहमत हैं?", "This chat will be deleted permanently. Are you sure?"))) return;

    try {
      const token = await authToken();
      await deleteConversation(token, id);
      setConversations((prev) => prev.filter((c) => c.id !== id));
      if (activeId === id) {
        navigate("/chat", { replace: true });
      }
    } catch (err) {
      setError(errorText(err));
    }
  }

  async function handleSignOut(): Promise<void> {
    abortRef.current?.abort();
    try {
      await signOut();
      navigate("/chat", { replace: true });
    } catch (err) {
      setError(errorText(err));
    }
  }

  // User ka sawal composer mein bhar deta hai, user badal kar bhejta hai. Purani baatein nahi chhedte.
  function handleEditQuestion(text: string): void {
    if (sending) return;
    setInput(text);
    textareaRef.current?.focus();
  }

  // Aakhri sawal ko dobara bhejte hain: uska purana jawab hata kar naya banta hai.
  function handleRegenerate(): void {
    if (!canRegenerate) return;
    const idx = messages.map((m) => m.role).lastIndexOf("user");
    const question = idx >= 0 ? messages[idx] : undefined;
    if (question === undefined) return;
    void handleSend({ text: question.content, base: messages.slice(0, idx) });
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    void handleSend();
  }

  // Likhne ya bolne par: photo ke baad apne-aap bhejne ka nishan hata do.
  function handleComposerInput(text: string): void {
    autoSendAfterPhotoRef.current = false;
    setInput(text);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>): void {
    // Computer par Enter bhejta hai, Shift+Enter nayi line. IME (Hindi keyboard) composition ke beech nahi bhejta.
    // Phone/tablet (touch) par Enter hamesha nayi line: bhejne ke liye upar-teer wala button, jaise Claude aur ChatGPT mein.
    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing && !prefersEnterNewline()) {
      event.preventDefault();
      void handleSend();
    }
  }

  const lastAssistantKey: string | null =
    [...messages].reverse().find((m) => m.role === "assistant")?.key ?? null;

  // Profile fail ho to "लोड हो रहा है…" par atkaayen nahi, saaf batayen.
  const profileFailed = isMember && profile === null && error !== null;
  const placeholder = profileFailed
    ? tx("प्रोफ़ाइल नहीं खुली। ऊपर का संदेश देखें।", "Profile did not open. See the message above.")
    : guestBlocked
        ? tx("आज के मुफ़्त संदेश खत्म हो गए", "Today's free messages are over")
        : t(uiLang, "composerPlaceholder");

  // Export ki file ka naam: is chat ka title, nahi mila to default.
  const conversationTitleForExport = conversations.find((c) => c.id === activeId)?.title ?? "Sthamly चैट";

  return (
    <div className="chat-layout">
      {sidebarMounted && (
      <Suspense fallback={null}>
      <ChatSidebar
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        isGuest={isGuest}
        isMember={isMember}
        searchMessages={async (term, signal) => {
          const token = await getAccessToken();
          if (!token) return [];
          return (await searchConversationMessages(token, term, signal)).results;
        }}
        email={isMember ? (user?.email ?? null) : null}
        planName={plan?.name ?? null}
        historyState={profile === null ? "loading" : profile.history_enabled ? "on" : "off"}
        conversations={conversations}
        activeId={activeId}
        hasMore={nextCursor !== null}
        busy={sending}
        newChatDisabled={status === "loading"}
        currentLang={currentLang}
        onLanguage={(code) => void handleLanguage(code)}
        onNewChat={handleNewChat}
        onOpen={openConversation}
        onDelete={(id) => void handleDelete(id)}
        getAccessToken={getAccessToken}
        onRenamed={(id, title) =>
          setConversations((prev) => prev.map((c) => (c.id === id ? { ...c, title } : c)))
        }
        onLoadMore={() => void handleLoadMore()}
        onSignOut={() => void handleSignOut()}
        collapsed={sidebarCollapsed}
        onToggleCollapse={toggleSidebarCollapsed}
      />
      </Suspense>
      )}

      <main className={`chat-main${!loadingMessages && messages.length === 0 ? " chat-main--empty" : ""}`}>
        <HomeTopBar
          onOpenMenu={() => {
            // Desktop par menu button sidebar ko chhota/bada karta hai; mobile par drawer kholta hai.
            if (isDesktopLayout()) {
              toggleSidebarCollapsed();
              return;
            }
            setSidebarMounted(true);
            setSidebarOpen(true);
          }}
          onNewChat={handleNewChat}
          exportSlot={
            activeId !== null && (isMember || messages.some((m) => m.content.trim().length > 0 || m.image || m.attachment)) ? (
              <ChatHeaderMenu
                conversationId={activeId}
                title={conversationTitleForExport}
                isMember={isMember}
                messages={messages.filter((m) => !m.pending)}
                outline={messages
                  .filter((m) => m.role === "user" && m.content.trim().length > 0)
                  .map((m) => ({ id: m.key, text: m.content.trim() }))}
                currentProjectId={conversations.find((c) => c.id === activeId)?.project_id ?? null}
                getAccessToken={getAccessToken}
                onRenamed={(title) =>
                  setConversations((prev) => prev.map((c) => (c.id === activeId ? { ...c, title } : c)))
                }
                onDelete={() => void handleDelete(activeId)}
              />
            ) : undefined
          }
        />

        {/* Dashboard sirf khali nayi chat par: sawal bhejte hi ya purani chat khulne par poori tarah hat jaata hai. */}
        {prefs.role === "user" && isDashboardRole(activeCategory) && !loadingMessages && messages.length === 0 && (
          <RoleDashboard
            active={activeCategory}
            roles={prefs.roles}
            onChangeCategory={(id) => {
              setHomeCategory(id);
              setPrefs({ ...prefs, lastRole: id as PickableRole });
            }}
            onPickTool={handlePickTool}
            userId={user?.id}
            onOpenRoom={(code) => navigate(`/room/${code}`)}
            onSendPrompt={(t) => void handleSend({ text: t, base: messages })}
            onAskAboutNews={(text, aid) => {
              if (aid) setAgentId(aid);
              void handleSend({ text, base: messages, agentId: aid ?? agentId });
            }}
            onSaveRoles={(roles) => {
              const next = settleRoles(roles, prefs.lastRole);
              setPrefs({ ...prefs, roles: next.roles, lastRole: next.lastRole });
            }}
            getToken={() => getAccessToken()}
          />
        )}

        <section className="chat-messages" aria-live="polite">
          {loadingMessages && <p className="muted">{t(uiLang, "chatLoading")}</p>}
          {!loadingMessages && convoEmpty && messages.length === 0 && (
            <p className="muted small" role="status">
              {tx("इस बातचीत में अभी कोई संदेश सेव नहीं है। नीचे लिखकर बात जारी रखें।", "No messages are saved in this chat yet. Type below to continue.")}
            </p>
          )}

          {!loadingMessages && messages.length === 0 && (
            prefs.role === "partner" ? (
              <PartnerHome
                onAction={handlePartnerAction}
                onExit={() => setPrefs({ ...prefs, role: "user" })}
              />
            ) : (
              <div className="home-calm">
                <HomeToolPanel
                  dashboardOn={prefs.role === "user" && isDashboardRole(activeCategory)}
                  active={activeCategory}
                  onChangeCategory={(id) => {
                    setHomeCategory(id);
                    // Akhri rol yaad rakho: agli baar wahi khulega.
                    if (id !== "voice") setPrefs({ ...prefs, lastRole: id as PickableRole });
                    // Rol ka tab hi chat ka mode hai (ek hi patti, dohra nahi).
                    }}
                  onPickTool={handlePickTool}
                  onSendPrompt={(t) => void handleSend({ text: t, base: messages })}
                  onSpeak={handleTranscript}
                  getToken={() => getAccessToken()}
                  onMicError={handleMicError}
                  voiceDisabled={!ready || sending}
                  showVoice={voiceOn}
                />
                {isGuest && (
                  <p className="small">{tx(`मेहमान के रूप में आज ${GUEST_MESSAGES_PER_DAY} संदेश मुफ़्त हैं।`, `As a guest you get ${GUEST_MESSAGES_PER_DAY} free messages today.`)}</p>
                )}
              </div>
            )
          )}

          {messages.map((m) => (
            <article key={m.key} id={`msg-${m.key}`} className={`bubble ${m.role}`}>
              {m.attachment !== undefined && <UserAttachment attachment={m.attachment} />}
              {m.image !== undefined && (
                <AiImageBlock
                  src={m.image}
                  disabled={sending}
                  onOpen={openImage}
                  onEdit={(src) => void pickForEdit(src)}
                  onRemoveBackground={(src) => void removeBackgroundFrom(src)}
                />
              )}
              {m.role === "assistant" && agentId !== null && agentName !== null && !m.pending && m.content.length > 0 && (
                <p className="bubble-agent-name muted small">🤖 {agentName}</p>
              )}
              {m.pending && m.status !== undefined ? (
                <GenProgress status={m.status} startedAt={m.startedAt} estimateMs={m.estimateMs} />
              ) : (
                <div className={m.role === "assistant" ? "bubble-text bubble-md" : "bubble-text"}>
                  {m.role === "assistant" ? (
                    (() => {
                      const md = (
                        <FormSubmitContext.Provider value={(t: string) => void handleSend({ text: t, base: messages, formSubmit: true })}>
                          <ActionSendContext.Provider value={(t: string) => void handleSend({ text: t, base: messages })}>
                            <Markdown text={m.content} onImageOpen={openImage} />
                          </ActionSendContext.Provider>
                        </FormSubmitContext.Provider>
                      );
                      // Lamba jawab box mein, copy/share ke saath. Chhota jawab jaisa tha vaisa.
                      return !m.pending && isLongAnswer(m.content) ? (
                        <LongAnswerCard text={m.content}>{md}</LongAnswerCard>
                      ) : (
                        md
                      );
                    })()
                  ) : m.content}
                  {m.pending && (
                    <span className="cursor" aria-hidden="true">
                      ▍
                    </span>
                  )}
                </div>
              )}
              {m.role === "assistant" && !m.pending && m.nextChips !== undefined && m.nextChips.length > 0 && (
                <div className="msg-actions follow-ups next-chips" role="group" aria-label="अगला कदम">
                  {m.nextChips.map((c) => (
                    <button
                      key={c.label}
                      type="button"
                      className="msg-action"
                      disabled={sending}
                      onClick={() => void handleSend({ text: c.text, base: messages })}
                    >
                      {c.label}
                    </button>
                  ))}
                </div>
              )}
              {m.role === "assistant" && !m.pending && m.followUps !== undefined && m.followUps.length > 0 && (
                <div className="msg-actions follow-ups" role="group" aria-label="अगला कदम">
                  {m.followUps.map((f) => (
                    <button
                      key={f.label}
                      type="button"
                      className="msg-action"
                      disabled={sending}
                      onClick={() => void runFollowUp(f)}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              )}
              {m.role === "assistant" && m.confirm && (
                <GmailConfirmCard
                  req={m.confirm}
                  state={m.confirmState ?? "pending"}
                  note={m.confirmNote}
                  getToken={getAccessToken}
                  onChange={(next) =>
                    setMessages((prev) =>
                      prev.map((x) => (x.key === m.key ? { ...x, ...next } : x)),
                    )
                  }
                />
              )}
              {m.role === "assistant" && m.liveRequested === true && !m.pending && (
                <Suspense fallback={null}>
                  <LiveSources found={m.liveFound === true} sources={m.sources ?? []} />
                </Suspense>
              )}
              {m.role === "assistant" && !m.pending && m.content.length > 0 && (
                <EngineNotes userText={precedingUserText(messages, m)} mode={mode} />
              )}
              {m.role === "user" && !m.pending && (
                <div className="msg-actions" role="group" aria-label="सवाल के विकल्प">
                  <UserMessageMenu
                    text={m.content}
                    disabled={sending}
                    onEdit={() => handleEditQuestion(m.content)}
                  />
                </div>
              )}
              {m.stopped && <p className="muted small">जवाब बीच में रोका गया।</p>}
              {m.role === "assistant" && !m.pending && m.content.length > 0 && (
                <MessageActions
                  text={m.content}
                  onRegenerate={
                    canRegenerate && m.key === lastAssistantKey ? handleRegenerate : undefined
                  }
                  onExpert={
                    precedingUserText(messages, m) !== ""
                      ? () => setExpertQuestion(precedingUserText(messages, m))
                      : undefined
                  }
                  onVerify={
                    precedingUserText(messages, m) !== ""
                      ? () => setVerifyFor({ question: precedingUserText(messages, m), answer: m.content })
                      : undefined
                  }
                />
              )}
              {m.role === "assistant" && !m.pending && m.content.length > 0 && (
                <VerdictBadge ticket={verificationFor(m.content)} />
              )}
            </article>
          ))}
          <div ref={endRef} />
        </section>

        <ExpertRating getAccessToken={getAccessToken} />

        {expertQuestion !== null && (
          <Suspense fallback={null}>
            <ExpertSheet question={expertQuestion} getAccessToken={getAccessToken} onClose={closeExpert} />
          </Suspense>
        )}

        {verifyFor !== null && (
          <Suspense fallback={null}>
            <VerifyExpertSheet
              question={verifyFor.question}
              answer={verifyFor.answer}
              homeCategory={activeCategory}
              getAccessToken={getAccessToken}
              onClose={() => setVerifyFor(null)}
              onPaid={() => {
                // Paisa aate hi ticket pending ho jaata hai; list phir se lo.
                void loadVerifications();
              }}
            />
          </Suspense>
        )}

        {guestBlocked && (
          <section
            className="card"
            role="region"
            aria-label="लॉग-इन करें"
            style={{ margin: "0 16px 8px" }}
          >
            <h2>{tx("आज के मुफ़्त संदेश खत्म हो गए", "Today's free messages are over")}</h2>
            <p className="muted small">
              {tx("आगे बात जारी रखने और अपनी बातचीत सेव करने के लिए लॉग-इन करें। कल फिर मुफ़्त संदेश मिलेंगे।", "Log in to keep chatting and save your conversations. You get free messages again tomorrow.")}
            </p>
            <Link
              to="/login"
              className="btn-primary"
              style={{ textDecoration: "none", alignSelf: "flex-start" }}
              onClick={() => track("guest_login_click")}
            >
              {tx("लॉग-इन करें", "Log in")}
            </Link>
          </section>
        )}

        {memOnboard === "ask" && (
          <div className="mem-onboard" role="status" style={{ margin: "0 16px 8px" }}>
            <p className="mem-onboard-q">
              आपका काम या दुकान किस तरह की है, और शहर कौन सा है? नीचे लिखें, मैं याद रख लूँगा। न बताना हो तो "छोड़ें" लिखें।
            </p>
            <button
              type="button"
              className="mem-onboard-skip"
              onClick={() => {
                markOnboardDone();
                setMemOnboard("off");
              }}
            >
              {tx("अभी नहीं", "Not now")}
            </button>
          </div>
        )}
        {errorInfo !== null && (
          <ErrorPanel
            info={errorInfo}
            onRetry={errorInfo.canRetry ? handleRetry : undefined}
            onLogin={() => navigate("/login")}
            onTypeInstead={() => textareaRef.current?.focus()}
            onDismiss={() => setError(null)}
          />
        )}
        {errorInfo === null && error !== null && (
          <div className="chat-error chat-error-row" role="alert" style={{ margin: "0 16px 8px" }}>
            <div className="chat-error-body">
              <p style={{ margin: 0 }}>{error}</p>
              {creditsError !== null && error === creditsError && (
                <Link to="/plans" className="btn-ghost" style={{ marginTop: 8, display: "inline-block" }}>
                  {tx("प्लान देखें / Upgrade करें", "See plans / Upgrade")}
                </Link>
              )}
              {profileFailed && (
                <button
                  type="button"
                  className="btn-ghost"
                  onClick={handleRetryProfile}
                  style={{ marginTop: 8 }}
                >
                  {tx("फिर से कोशिश करें", "Try again")}
                </button>
              )}
            </div>
            <button
              type="button"
              className="chat-error-close"
              onClick={() => setError(null)}
              aria-label="संदेश बंद करें"
            >
              ✕
            </button>
          </div>
        )}

        <ChatComposer
          input={input}
          onInput={handleComposerInput}
          onKeyDown={handleKeyDown}
          onSubmit={handleSubmit}
          onStop={handleStop}
          placeholder={placeholder}
          textareaRef={textareaRef}
          composerPlusRef={composerPlusRef}
          attachment={attachment}
          onClearAttachment={clearAttachment}
          onFile={(file) => void handleFile(file)}
          modeLabel={findMode(mode).label}
          sending={sending}
          canSend={canSend}
          guestBlocked={guestBlocked}
          isGuest={isGuest}
          isMember={isMember}
          ready={ready}
          onVoiceAutoSend={handleVoiceAutoSend}
          onMicError={handleMicError}
          onTranscript={handleTranscript}
          getAccessToken={() => getAccessToken()}
        />
      </main>

      {viewing !== null && (
        <Suspense fallback={null}>
          <ImageViewer
            src={viewing.src}
            alt={viewing.alt}
            onClose={() => setViewing(null)}
            watermark={plan === null || plan.name === "free"}
          />
        </Suspense>
      )}
    </div>
  );
}