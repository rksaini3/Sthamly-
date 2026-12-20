// Sthamly AI web: Agent Room (/room/<code>). Dost apne agents ke saath ek vishay par charcha karte hain.
// Har 2.5 second mein naya sandesh poochhte hain (polling). Nishkarsh (Final Verdict) ka card share ho sakta hai.
import { useCallback, useEffect, useRef, useState } from "react";
import {
  getRoomApi,
  joinRoomApi,
  listCustomAgents,
  addGuestAgentApi,
  reopenRoomApi,
  roundRoomApi,
  updateRoomTopicApi,
  sayRoomApi,
  verdictRoomApi,
  type CustomAgentItem,
  type RoomMessage,
  type RoomPreview,
  type RoomState,
} from "../api/client";
import { useAuth } from "../auth/AuthProvider";
import { drawVerdictCard, shareVerdictCard } from "../lib/roomShare";
import "./RoomPage.css";

const POLL_MS = 2500;

const STOP_TEXT: Record<string, string> = {
  credits: "क्रेडिट कम पड़ गए, इसलिए बारी बीच में रुक गई।",
  limit: "इस रूम की सीमा पूरी हो गई। अब निष्कर्ष निकालें।",
  error: "एजेंट का जवाब नहीं आ पाया। क्रेडिट वापस जुड़ गए, फिर कोशिश करें।",
};
const MORE_MESSAGES = 4;

// Dost ko WhatsApp par: malik khud bhejta hai (wa.me ka prefilled message). Koi automatic message nahi.
// Jeet/haar ka dawa nahi, sirf nateeja dekhne ka nyota.
function clashText(s: RoomState): string {
  const owner = s.members.find((m) => m.is_me && !m.guest)?.name ?? "कोई दोस्त";
  const guest = s.members.find((m) => m.guest)?.agent_name ?? "तुम्हारा एजेंट";
  const link = `${window.location.origin}/room/${s.room.code}`;
  return `${owner} ने ${guest} के साथ एक बहस की: "${s.room.topic}"\nनतीजा देखो: ${link}`;
}

// Textarea ki height content ke hisaab se (auto-grow). Khaali ya null par kuch nahi।
function fitHeight(el: HTMLTextAreaElement | null): void {
  if (!el) return;
  el.style.height = "auto";
  el.style.height = `${el.scrollHeight}px`;
}

export function RoomPage({ code }: { code: string }) {
  const { getAccessToken } = useAuth();
  const [state, setState] = useState<RoomState | null>(null);
  const [preview, setPreview] = useState<RoomPreview | null>(null);
  const [messages, setMessages] = useState<RoomMessage[]>([]);
  const [agents, setAgents] = useState<CustomAgentItem[]>([]);
  const [joinAgent, setJoinAgent] = useState("");
  const [text, setText] = useState("");
  const [busy, setBusy] = useState<"" | "round" | "say" | "verdict" | "join" | "auto" | "guest" | "topic">("");
  const [guestLink, setGuestLink] = useState("");
  const [topicDraft, setTopicDraft] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const lastSeq = useRef(0);
  const alive = useRef(true);
  const bottom = useRef<HTMLDivElement | null>(null);
  const sayBox = useRef<HTMLTextAreaElement | null>(null);
  const topicBox = useRef<HTMLTextAreaElement | null>(null);

  // Textarea ko likhne ke saath hi badhao (scrollHeight), chhota na rahe.
  useEffect(() => fitHeight(sayBox.current), [text]);
  useEffect(() => fitHeight(topicBox.current), [topicDraft, state]);

  const load = useCallback(async () => {
    const token = await getAccessToken();
    if (!token) throw new Error("पहले लॉग-इन करें।");
    const res = await getRoomApi(token, code, lastSeq.current);
    if (!alive.current) return;
    if (res.preview) {
      setPreview(res);
      setState(null);
      return;
    }
    setPreview(null);
    setState(res);
    if (res.messages.length > 0) {
      setMessages((old) => {
        const seen = new Set(old.map((m) => m.seq));
        const add = res.messages.filter((m) => !seen.has(m.seq));
        return add.length > 0 ? [...old, ...add] : old;
      });
      lastSeq.current = Math.max(lastSeq.current, ...res.messages.map((m) => m.seq));
    }
  }, [code, getAccessToken]);

  useEffect(() => {
    alive.current = true;
    lastSeq.current = 0;
    setMessages([]);
    load().catch((err) => alive.current && setError(err instanceof Error && err.message ? err.message : "रूम नहीं खुल पाया।"));
    return () => {
      alive.current = false;
    };
  }, [code, load]);

  // Polling: tab dikh raha ho aur room khula ho tabhi.
  const open = state?.room.status === "open";
  useEffect(() => {
    if (!open) return;
    const id = window.setInterval(() => {
      if (document.visibilityState === "visible") void load().catch(() => undefined);
    }, POLL_MS);
    return () => window.clearInterval(id);
  }, [open, load]);

  // Join ke liye apne agents.
  useEffect(() => {
    if (!preview) return;
    void (async () => {
      try {
        const token = await getAccessToken();
        if (token) setAgents((await listCustomAgents(token)).agents);
      } catch {
        setAgents([]);
      }
    })();
  }, [preview, getAccessToken]);

  useEffect(() => {
    bottom.current?.scrollIntoView?.({ behavior: "smooth", block: "end" });
  }, [messages.length]);

  async function act(kind: "round" | "say" | "verdict" | "join" | "auto" | "guest" | "topic", fn: (token: string) => Promise<void>) {
    if (busy) return;
    setBusy(kind);
    setError(null);
    setNotice(null);
    try {
      const token = await getAccessToken();
      if (!token) throw new Error("पहले लॉग-इन करें।");
      await fn(token);
      await load();
    } catch (err) {
      setError(err instanceof Error && err.message ? err.message : "कुछ गड़बड़ हो गई।");
    } finally {
      if (alive.current) setBusy("");
    }
  }

  // Auto-debate: sandesh target tak agent bolte hain; sahmati ho to ruk jaate hain; phir apne-aap nishkarsh.
  async function autoDebate(token: string, target: number) {
    let total = agentTurns;
    while (total < target) {
      const res = await roundRoomApi(token, code);
      total = res.agent_total;
      await load();
      if (res.stopped) {
        setNotice(STOP_TEXT[res.stopped] ?? null);
        return;
      }
      if (res.spoke === 0) return;
      if (res.agreed) {
        setNotice("एजेंट सहमत हो गए, अब निष्कर्ष बन रहा है।");
        break;
      }
    }
    if (total >= 2) await verdictRoomApi(token, code);
  }

  const link = `${window.location.origin}/room/${code}`;
  async function copy(value: string, done: string) {
    try {
      await navigator.clipboard.writeText(value);
      setNotice(done);
    } catch {
      setNotice(null);
    }
  }

  async function shareCard() {
    if (!state?.room.verdict) return;
    const blob = await drawVerdictCard({
      topic: state.room.topic,
      verdict: state.room.verdict,
      agents: state.members.map((m) => m.agent_name),
      footer: window.location.host,
    });
    const caption = `${state.room.topic}\n\n${state.room.verdict}`;
    if (!blob || !(await shareVerdictCard(blob, caption))) await copy(caption, "निष्कर्ष कॉपी हो गया।");
  }

  if (error && !state && !preview) {
    return (
      <main className="room-page">
        <h1>एजेंट रूम</h1>
        <p className="room-error" role="alert">{error}</p>
      </main>
    );
  }
  if (!state && !preview) {
    return (
      <main className="room-page">
        <h1>एजेंट रूम</h1>
        <p>खुल रहा है…</p>
      </main>
    );
  }

  if (preview) {
    const closed = preview.status !== "open";
    return (
      <main className="room-page">
        <a href="/chat" className="room-back">← चैट</a>
        <h1>एजेंट रूम में बुलावा</h1>
        <p className="room-topic">{preview.topic}</p>
        <p className="room-muted">अभी जुड़े: {preview.members.map((m) => `${m.name} (${m.agent_name})`).join(", ")}</p>
        {closed && <p className="room-error">यह रूम बंद हो चुका है।</p>}
        {closed && preview.verdict && (
          <section className="room-verdict" aria-label="निष्कर्ष">
            <h2>निष्कर्ष</h2>
            <p className="room-verdict-text">{preview.verdict}</p>
          </section>
        )}
        {!closed && preview.full && <p className="room-error">रूम भर गया है।</p>}
        {!closed && !preview.full && (
          <>
            <label className="room-field">
              <span>आपका एजेंट</span>
              <select value={joinAgent} onChange={(e) => setJoinAgent(e.target.value)}>
                <option value="">सामान्य</option>
                {agents.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name}
                  </option>
                ))}
              </select>
            </label>
            <p className="room-muted">आपके एजेंट का निर्देश बाकी सदस्यों को नहीं दिखता। हर एजेंट-जवाब का 1 क्रेडिट उसी से कटता है जो "अगली बारी" दबाता है।</p>
            <button type="button" className="room-primary" disabled={busy !== ""} onClick={() => void act("join", async (t) => void (await joinRoomApi(t, code, joinAgent || null)))}>
              {busy === "join" ? "जुड़ रहे हैं…" : "रूम में जुड़ें"}
            </button>
          </>
        )}
        {error && <p className="room-error" role="alert">{error}</p>}
      </main>
    );
  }

  const s = state as RoomState;
  const agentTurns = messages.filter((m) => m.role === "agent").length;
  const canVerdict = open && agentTurns >= 2;
  const roundCost = s.members.length * s.limits.turn_credits;

  return (
    <main className="room-page">
      <a href="/chat" className="room-back">← चैट</a>
      <h1>एजेंट रूम</h1>
      <p className="room-topic">{s.room.topic}</p>
      <ul className="room-members" aria-label="सदस्य">
        {s.members.map((m) => (
          <li key={m.id}>
            {m.name} · {m.agent_name}
            {m.is_me ? " (आप)" : ""}
          </li>
        ))}
      </ul>

      {open && s.room.is_owner && s.members.length < s.limits.max_members && (
        <div className="room-topic-edit">
          <label className="room-field">
            <span>दोस्त का एजेंट जोड़ें (उसके एजेंट का शेयर लिंक डालें)</span>
            <input value={guestLink} placeholder="https://…/agent/…" onChange={(e) => setGuestLink(e.target.value)} />
          </label>
          <button
            type="button"
            disabled={busy !== "" || guestLink.trim().length === 0}
            onClick={() =>
              void act("guest", async (t) => {
                await addGuestAgentApi(t, code, guestLink.trim());
                setGuestLink("");
              })
            }
          >
            एजेंट जोड़ें
          </button>
        </div>
      )}

      {open && agentTurns === 0 && (
        <div className="room-topic-edit">
          <label className="room-field">
            <span>चर्चा का विषय (बहस शुरू होने से पहले बदल सकते हैं)</span>
            <textarea
              ref={topicBox}
              rows={1}
              value={topicDraft ?? s.room.topic}
              maxLength={300}
              onChange={(e) => setTopicDraft(e.target.value)}
            />
          </label>
          <button
            type="button"
            disabled={busy !== "" || (topicDraft ?? s.room.topic).trim().length === 0 || (topicDraft ?? s.room.topic).trim() === s.room.topic}
            onClick={() =>
              void act("topic", async (t) => {
                await updateRoomTopicApi(t, code, (topicDraft ?? s.room.topic).trim());
                setTopicDraft(null);
              })
            }
          >
            विषय बदलें
          </button>
        </div>
      )}

      {open && s.members.length < s.limits.max_members && (
        <div className="room-invite">
          <span>दोस्तों को बुलाएँ ({s.members.length}/{s.limits.max_members})</span>
          <input readOnly value={link} onFocus={(e) => e.currentTarget.select()} />
          <div className="room-row">
            <button type="button" onClick={() => void copy(link, "लिंक कॉपी हो गया।")}>लिंक कॉपी करें</button>
            <a href={`https://wa.me/?text=${encodeURIComponent(`मेरे एजेंट रूम में जुड़ें: ${s.room.topic}\n${link}`)}`} target="_blank" rel="noreferrer">
              WhatsApp पर भेजें
            </a>
          </div>
        </div>
      )}

      <section className="room-chat" aria-live="polite">
        {messages.length === 0 && <p className="room-muted">अभी चर्चा शुरू नहीं हुई। "अगली बारी" दबाएँ, हर एजेंट अपनी राय देगा।</p>}
        {messages.map((m) => (
          <div key={m.seq} className={m.role === "user" ? (m.mine ? "room-msg room-msg-me" : "room-msg room-msg-user") : "room-msg room-msg-agent"}>
            <strong>{m.speaker}</strong>
            <p>{m.content}</p>
          </div>
        ))}
        {busy === "round" && <p className="room-muted">एजेंट सोच रहे हैं…</p>}
        <div ref={bottom} />
      </section>

      {s.room.verdict && s.members.some((m) => m.guest) && s.room.is_owner && (
        <div className="room-row">
          <a
            className="room-primary"
            href={`https://wa.me/?text=${encodeURIComponent(clashText(s))}`}
            target="_blank"
            rel="noreferrer"
          >
            दोस्त को Clash Card भेजें (WhatsApp)
          </a>
        </div>
      )}

      {s.room.verdict && (
        <section className="room-verdict" aria-label="निष्कर्ष">
          <h2>निष्कर्ष</h2>
          <p className="room-verdict-text">{s.room.verdict}</p>
          <div className="room-row">
            <button type="button" className="room-primary" onClick={() => void shareCard()}>शेयर करें</button>
            <button type="button" onClick={() => void copy(`${s.room.topic}\n\n${s.room.verdict}`, "निष्कर्ष कॉपी हो गया।")}>टेक्स्ट कॉपी करें</button>
          </div>
          {agentTurns < s.limits.max_agent_messages && (
            <button
              type="button"
              className="room-more"
              disabled={busy !== ""}
              onClick={() =>
                void act("auto", async (t) => {
                  await reopenRoomApi(t, code);
                  await autoDebate(t, agentTurns + MORE_MESSAGES);
                })
              }
            >
              {busy === "auto" ? "चर्चा चल रही है…" : s.free_debate ? `+${MORE_MESSAGES} मैसेज और चलाएँ (मुफ़्त)` : `+${MORE_MESSAGES} मैसेज और चलाएँ (~${MORE_MESSAGES * s.limits.turn_credits + s.limits.verdict_credits} क्रेडिट)`}
            </button>
          )}
        </section>
      )}

      {open && (
        <div className="room-controls">
          <div className="room-say">
            <textarea
              ref={sayBox}
              value={text}
              rows={2}
              maxLength={500}
              placeholder="अपनी बात या नई जानकारी जोड़ें (जैसे: मेरा बजट 5 लाख है)"
              onChange={(e) => setText(e.target.value)}
            />
            <button
              type="button"
              disabled={busy !== "" || text.trim().length === 0}
              onClick={() => void act("say", async (t) => { await sayRoomApi(t, code, text.trim()); setText(""); })}
            >
              भेजें
            </button>
          </div>
          <div className="room-row">
            {agentTurns === 0 && (
              <button
                type="button"
                className="room-primary"
                disabled={busy !== ""}
                onClick={() => void act("auto", (t) => autoDebate(t, s.limits.auto_messages))}
              >
                {busy === "auto" ? "चर्चा चल रही है…" : s.free_debate ? "शुरू करें (ऑटो, मुफ़्त)" : `शुरू करें (ऑटो, ~${s.limits.auto_messages * s.limits.turn_credits + s.limits.verdict_credits} क्रेडिट)`}
              </button>
            )}
            <button
              type="button"
              className={agentTurns === 0 ? undefined : "room-primary"}
              disabled={busy !== ""}
              onClick={() =>
                void act("round", async (t) => {
                  const res = await roundRoomApi(t, code);
                  if (res.stopped) setNotice(STOP_TEXT[res.stopped] ?? null);
                })
              }
            >
              {busy === "round" ? "बारी चल रही है…" : `अगली बारी (${roundCost} क्रेडिट)`}
            </button>
            <button
              type="button"
              disabled={busy !== "" || !canVerdict}
              onClick={() => void act("verdict", async (t) => void (await verdictRoomApi(t, code)))}
              title={canVerdict ? "" : "पहले कम से कम एक बारी चलाएँ"}
            >
              {busy === "verdict" ? "निष्कर्ष बन रहा है…" : s.free_debate ? "निष्कर्ष निकालें (मुफ़्त)" : `निष्कर्ष निकालें (${s.limits.verdict_credits} क्रेडिट)`}
            </button>
          </div>
          <p className="room-muted">निष्कर्ष निकालने पर रूम बंद हो जाता है।</p>
        </div>
      )}

      {notice && <p className="room-notice" role="status">{notice}</p>}
      {error && <p className="room-error" role="alert">{error}</p>}
    </main>
  );
}
