import { useEffect, useRef, useState } from "react";
import { MicIcon, ROUND_BUTTON_STYLE } from "./PushToTalkButton";
import { createLevelMeter, type LevelMeter } from "./levelMeter";

// Live bolne ka button (ChatGPT / Claude ki tarah). Browser ka apna speech engine chalta hai (Chrome, Edge, Android).
// Shabd input mein dikhte jaate hain. Thodi der chup rahne par apne-aap bhej diya jaata hai.
// Audio hamare server par nahi jaata, isliye server ka kharcha nahi. Jahan ye nahi hai (Firefox), purana push-to-talk chalta hai.

// Itni der bolna band ho to sandesh apne-aap bhej do.
const PAUSE_MS = 1800;
const LANG = "hi-IN";

interface SpeechAlternative {
  transcript: string;
}
interface SpeechResultLike {
  isFinal: boolean;
  0: SpeechAlternative;
}
interface SpeechResultEvent {
  resultIndex: number;
  results: { length: number; [index: number]: SpeechResultLike };
}
interface SpeechErrorEvent {
  error: string;
}
interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((e: SpeechResultEvent) => void) | null;
  onerror: ((e: SpeechErrorEvent) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}
type SpeechCtor = new () => SpeechRecognitionLike;

function getSpeechCtor(): SpeechCtor | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as { SpeechRecognition?: SpeechCtor; webkitSpeechRecognition?: SpeechCtor };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

// Do tukde jodta hai. Agla tukda pichle tukde ke aakhri shabdon se shuru ho to wahi shabd na dohrayein.
export function mergeChunk(prev: string, next: string): string {
  const a = prev.split(/\s+/).filter((w) => w.length > 0);
  const b = next.split(/\s+/).filter((w) => w.length > 0);
  if (a.length === 0) return b.join(" ");
  if (b.length === 0) return a.join(" ");
  let overlap = Math.min(a.length, b.length);
  for (; overlap > 0; overlap--) {
    if (a.slice(a.length - overlap).join(" ") === b.slice(0, overlap).join(" ")) break;
  }
  return [...a, ...b.slice(overlap)].join(" ");
}

export function liveSpeechSupported(): boolean {
  return getSpeechCtor() !== null;
}

// Speech engine ki galti ka Hindi sandesh. no-speech aur aborted par kuch nahi dikhate.
function messageForError(error: string): string | null {
  if (error === "no-speech" || error === "aborted") return null;
  if (error === "not-allowed" || error === "service-not-allowed") {
    return "माइक की इजाज़त नहीं मिली। ब्राउज़र सेटिंग में माइक चालू करें।";
  }
  if (error === "network") return "आवाज़ की पहचान अभी नहीं हो पा रही। नेटवर्क चेक करें।";
  return "आवाज़ को लिखा नहीं जा सका। दोबारा कोशिश करें।";
}

export interface LiveSpeechButtonProps {
  // Sunna shuru/band hone par; composer ye dikhata hai ki textbox ki jagah lines aayein.
  onListeningChange?: (listening: boolean) => void;
  // Composer ko awaaz ka level dene ke liye: current mein level padhne ka function rakha jaata hai.
  levelRef?: { current: () => number };
  // Composer ko "abhi bhejo" dene ke liye: current mein function rakha jaata hai. Ye sunna band karke bola hua bhej deta hai.
  sendRef?: { current: (() => void) | null };
  // Composer ka abhi ka text. Mic shuru hote waqt yahi aage jodte hain.
  value: string;
  onChange: (text: string) => void;
  // Chup rehne par poora text bhejne ke liye.
  onAutoSend: (text: string) => void;
  onError: (message: string, code?: string) => void;
  disabled?: boolean;
}

export function LiveSpeechButton({
  value,
  onChange,
  onAutoSend,
  onError,
  disabled,
  onListeningChange,
  levelRef,
  sendRef,
}: LiveSpeechButtonProps) {
  const [listening, setListening] = useState(false);
  const recRef = useRef<SpeechRecognitionLike | null>(null);
  // Mic shuru hone se pehle ka text.
  const baseRef = useRef("");
  // Is session mein bola gaya poora text (pakka + adhura). Browser results ki poori list deta hai, isliye hum jodte nahi.
  const spokenRef = useRef("");
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const stopByUserRef = useRef(false);
  const sendOnEndRef = useRef(false);
  // Is session mein engine ne galti batayi ho to khaali text par alag sandesh nahi dikhana.
  const errorSeenRef = useRef(false);
  const cbRef = useRef({ onChange, onAutoSend, onError, onListeningChange });
  cbRef.current = { onChange, onAutoSend, onError, onListeningChange };
  // Level bars ke liye: mic ka stream sirf awaaz ka level padhne ke liye khulta hai. Speech engine ko isse fark nahi padta.
  const meterRef = useRef<LevelMeter | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const levelSource = useRef(() => meterRef.current?.level() ?? 0).current;
  useEffect(() => {
    if (levelRef) levelRef.current = levelSource;
  }, [levelRef, levelSource]);
  useEffect(() => {
    if (!sendRef) return;
    sendRef.current = () => {
      const rec = recRef.current;
      if (rec === null) return;
      // Bhejna hai: pause timer rokkar sunna band karo; onend mein bola hua text bheja jaayega.
      sendOnEndRef.current = true;
      clearTimer();
      rec.stop();
    };
    return () => {
      sendRef.current = null;
    };
  }, [sendRef]);
  useEffect(() => {
    cbRef.current.onListeningChange?.(listening);
  }, [listening]);

  function closeMeter(): void {
    meterRef.current?.close();
    meterRef.current = null;
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
  }

  // Level ke liye mic kholte hain. Fail ho to chup rehte hain: bars phir bhi chalti hain, bas level nahi dikhta.
  function attachMic(meter: LevelMeter): void {
    if (!navigator.mediaDevices?.getUserMedia) return;
    navigator.mediaDevices
      .getUserMedia({ audio: true })
      .then((stream) => {
        if (meterRef.current !== meter) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }
        streamRef.current = stream;
        meter.attach(stream);
      })
      .catch(() => undefined);
  }

  function clearTimer(): void {
    if (timerRef.current !== null) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }

  function spokenText(): string {
    return spokenRef.current;
  }

  function composed(): string {
    return [baseRef.current.trim(), spokenText()].filter((part) => part.length > 0).join(" ");
  }

  function restartPauseTimer(): void {
    clearTimer();
    timerRef.current = setTimeout(() => {
      timerRef.current = null;
      sendOnEndRef.current = true;
      recRef.current?.stop();
    }, PAUSE_MS);
  }

  // resume: browser ne khud session band kiya (Android/Chrome bolne ke beech mein bhi karta hai).
  // Tab text ko base maan kar sunna jaari rakhte hain, aur sirf pause timer ke baad bhejte hain.
  function start(resume: boolean): void {
    const Ctor = getSpeechCtor();
    if (Ctor === null) return;
    const rec = new Ctor();
    rec.lang = LANG;
    rec.continuous = true;
    rec.interimResults = true;

    if (resume) {
      baseRef.current = composed();
    } else {
      baseRef.current = value;
    }
    spokenRef.current = "";
    stopByUserRef.current = false;
    sendOnEndRef.current = false;
    errorSeenRef.current = false;

    rec.onresult = (e) => {
      // Browser har event mein shabd ke tukde bhejta hai, kabhi purane tukde dohraate hue. Har tukda jodte waqt
      // jo shabd pehle se aa chuke hain unhe dobara nahi jodte.
      let all = "";
      for (let i = 0; i < e.results.length; i++) {
        const r = e.results[i];
        if (r) all = mergeChunk(all, r[0].transcript);
      }
      spokenRef.current = all;
      cbRef.current.onChange(composed());
      if (spokenText().length > 0) restartPauseTimer();
    };

    rec.onerror = (e) => {
      const message = messageForError(e.error);
      // Asli galti par session rok do, aur adhura text nahi bhejte. no-speech jaisi baat par kuch nahi.
      errorSeenRef.current = true;
      if (message !== null) {
        stopByUserRef.current = true;
        cbRef.current.onError(message, e.error);
      }
    };

    rec.onend = () => {
      recRef.current = null;
      // Browser ne khud band kiya, user ne nahi, aur pause timer abhi chalu nahi: sunna jaari rakho.
      if (!stopByUserRef.current && !sendOnEndRef.current && composed().length > 0) {
        start(true);
        return;
      }
      clearTimer();
      const text = composed();
      const send = text.length > 0 && (sendOnEndRef.current || !stopByUserRef.current);
      closeMeter();
      setListening(false);
      baseRef.current = "";
      spokenRef.current = "";
      // Kuch nahi suna gaya aur koi galti bhi nahi: user ko batana, ki dobara bole.
      if (text.length === 0 && !errorSeenRef.current) {
        cbRef.current.onError("आवाज़ साफ़ सुनाई नहीं दी। दोबारा बोलें।", "empty");
      }
      if (send) cbRef.current.onAutoSend(text);
    };

    recRef.current = rec;
    setListening(true);
    // Meter user ke click ke andar hi banta hai, taaki AudioContext chalu rahe.
    if (!resume) {
      closeMeter();
      meterRef.current = createLevelMeter();
    }
    try {
      rec.start();
      if (!resume && meterRef.current) attachMic(meterRef.current);
    } catch {
      recRef.current = null;
      closeMeter();
      setListening(false);
      cbRef.current.onError("आवाज़ को लिखा नहीं जा सका। दोबारा कोशिश करें।");
    }
  }

  function toggle(): void {
    if (listening) {
      // User ne khud roka: text input mein rahega, bhejna user ke haath mein.
      stopByUserRef.current = true;
      clearTimer();
      recRef.current?.stop();
      return;
    }
    start(false);
  }

  useEffect(() => {
    return () => {
      clearTimer();
      recRef.current?.abort();
      recRef.current = null;
      closeMeter();
    };
  }, []);

  return (
    <div style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
      <button
        type="button"
        className={listening ? "btn-stop" : "btn-ghost"}
        style={ROUND_BUTTON_STYLE}
        onClick={toggle}
        disabled={disabled}
        aria-label={listening ? "रोकें" : "बोलकर लिखें"}
        aria-pressed={listening}
        title={listening ? "रोकें" : "बोलें, थोड़ी देर चुप रहने पर अपने-आप भेज दिया जाएगा"}
      >
        <MicIcon />
      </button>
      {listening && (
        <span aria-live="polite" style={{ position: "absolute", width: 1, height: 1, overflow: "hidden", clip: "rect(0 0 0 0)" }}>
          सुन रहा हूँ…
        </span>
      )}
    </div>
  );
}
