// Qubit Lab: do qubit ka chhota quantum simulator, chhatron ke liye.
// Sab kuch browser mein chalta hai. Server ya login ki zaroorat nahi.
// Sidebar ke "Simulator" link se khulta hai (/simulator).
// Bolkar chalana: browser ka live speech engine (Chrome, Edge, Android) hi-IN mein sunta hai.
// Audio server par nahi jaata, isliye server ka kharcha nahi. Jahan ye nahi hai, wahan button chalte hain.

import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import "./SimulatorPage.css";

type Complex = [number, number];
type Amps = [Complex, Complex, Complex, Complex];
type GateName = "H" | "X" | "Z" | "S";

const S = Math.SQRT1_2;
const ZERO: Complex = [0, 0];
const GATES: Record<GateName, [[Complex, Complex], [Complex, Complex]]> = {
  H: [[[S, 0], [S, 0]], [[S, 0], [-S, 0]]],
  X: [[[0, 0], [1, 0]], [[1, 0], [0, 0]]],
  Z: [[[1, 0], [0, 0]], [[0, 0], [-1, 0]]],
  S: [[[1, 0], [0, 0]], [[0, 0], [0, 1]]],
};

const add = (a: Complex, b: Complex): Complex => [a[0] + b[0], a[1] + b[1]];
const mul = (a: Complex, b: Complex): Complex => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]];
const prob = (a: Complex) => a[0] * a[0] + a[1] * a[1];

const QUBIT_NAMES = ["A", "B"];
const initial = (): Amps => [[1, 0], ZERO, ZERO, ZERO];

// Index ke bits: bit0 = A, bit1 = B.
const bitLabel = (k: number) => `${k & 1}${(k >> 1) & 1}`;

function applyOne(s: Amps, name: GateName, q: number): Amps {
  const U = GATES[name];
  const next = [...s] as Amps;
  const bit = 1 << q;
  for (let i = 0; i < 4; i++) {
    if (i & bit) continue;
    const j = i | bit;
    const a = s[i] ?? ZERO, b = s[j] ?? ZERO;
    next[i] = add(mul(U[0][0], a), mul(U[0][1], b));
    next[j] = add(mul(U[1][0], a), mul(U[1][1], b));
  }
  return next;
}

function applyCnot(s: Amps, c: number, t: number): Amps {
  const next = [...s] as Amps;
  const cb = 1 << c, tb = 1 << t;
  for (let i = 0; i < 4; i++) {
    if ((i & cb) && !(i & tb)) {
      const j = i | tb;
      const tmp = next[i] ?? ZERO;
      next[i] = next[j] ?? ZERO;
      next[j] = tmp;
    }
  }
  return next;
}

const fmt = (x: number) => (Math.abs(x) < 0.0005 ? "0.000" : x.toFixed(3));
function fmtAmp(a: Complex): string {
  if (a[0] === 0 && a[1] === 0) return "0";
  if (a[1] === 0) return fmt(a[0]);
  if (a[0] === 0) return `${fmt(a[1])}i`;
  return `${fmt(a[0])} ${a[1] < 0 ? "−" : "+"} ${fmt(Math.abs(a[1]))}i`;
}

type Step =
  | { kind: "gate"; name: GateName; q: number }
  | { kind: "cnot"; c: number; t: number }
  | { kind: "measure"; outcome: number };

function stepText(s: Step): string {
  if (s.kind === "measure") return `मापा (Measure): |${bitLabel(s.outcome)}⟩`;
  if (s.kind === "cnot") return `CNOT (${QUBIT_NAMES[s.c]}→${QUBIT_NAMES[s.t]})`;
  return `${s.name} on ${QUBIT_NAMES[s.q]}`;
}

// ---- Bolne ke command ----

export type VoiceCommand =
  | { kind: "gate"; name: GateName; qs: number[] }
  | { kind: "cnot"; c: number; t: number }
  | { kind: "measure" }
  | { kind: "reset" }
  | { kind: "bell" }
  | { kind: "status" };

const QA = ["a", "ए", "ऐ", "ay", "ey"];
const QB = ["b", "बी", "बि", "bee", "bi"];
const BOTH = ["दोनों", "both", "dono"];
const GATE_WORDS: Record<GateName, string[]> = {
  H: ["h", "एच", "hadamard", "हैडमार्ड", "हेडमार्ड", "हादमार्ड", "हैदमार्ड"],
  X: ["x", "एक्स"],
  Z: ["z", "ज़ेड", "जेड", "zed"],
  S: ["s", "एस"],
};

// Bolne ka text samajhta hai. Samajh na aaye to null.
export function parseVoiceCommand(raw: string): VoiceCommand | null {
  const text = raw.toLowerCase().replace(/[.,!?।]/g, " ").replace(/\s+/g, " ").trim();
  if (!text) return null;
  const tokens = text.split(" ");
  const has = (words: string[]) => words.some((w) => text.includes(w));

  if (has(["measure", "मापो", "मापें", "मापिए", "नापो", "मापना"])) return { kind: "measure" };
  if (has(["reset", "रीसेट", "दोबारा", "फिर से शुरू"])) return { kind: "reset" };
  if (has(["bell", "बेल"])) return { kind: "bell" };

  // Qubit ke shabd, bolne ke kram mein.
  const qubitOrder: number[] = [];
  for (const tok of tokens) {
    if (QA.includes(tok)) qubitOrder.push(0);
    else if (QB.includes(tok)) qubitOrder.push(1);
  }

  if (has(["cnot", "सीएनओटी", "सीनॉट", "सीएनॉट", "कनॉट"])) {
    if (qubitOrder.length < 2) return null;
    // Jo pehle bola gaya, wahi control. "ulta" ho to dono ka kram badal jaata hai.
    const [first, second] = qubitOrder;
    return { kind: "cnot", c: first ?? 0, t: second ?? 1 };
  }

  let gateName: GateName | null = null;
  for (const tok of tokens) {
    for (const g of Object.keys(GATE_WORDS) as GateName[]) {
      if (GATE_WORDS[g].includes(tok)) gateName = g;
    }
  }
  if (gateName) {
    if (has(BOTH)) return { kind: "gate", name: gateName, qs: [0, 1] };
    if (qubitOrder.length > 0) return { kind: "gate", name: gateName, qs: [qubitOrder[0] ?? 0] };
    return null;
  }

  if (has(["बताओ", "status", "अवस्था", "क्या हाल", "हाल"])) return { kind: "status" };
  return null;
}

// Amplitude se seedhi Hinglish summary, bolne ke liye.
function spokenState(amps: Amps): string {
  const parts: string[] = [];
  for (let k = 0; k < 4; k++) {
    const p = Math.round(prob(amps[k] ?? ZERO) * 100);
    if (p >= 1) parts.push(`${bitLabel(k)} ${p} प्रतिशत`);
  }
  return parts.length ? `अवस्था: ${parts.join(", ")}।` : "";
}

function speak(text: string) {
  try {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = "hi-IN";
    window.speechSynthesis.speak(u);
  } catch {
    // Awaaz na chale to screen par text hi kaafi hai.
  }
}

interface RecLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((e: { resultIndex: number; results: { length: number; [i: number]: { isFinal: boolean; 0: { transcript: string } } } }) => void) | null;
  onend: (() => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  start(): void;
  stop(): void;
}
type RecCtor = new () => RecLike;

function getRecognitionCtor(): RecCtor | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as { SpeechRecognition?: RecCtor; webkitSpeechRecognition?: RecCtor };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

export function SimulatorPage() {
  const [amps, setAmps] = useState<Amps>(initial);
  const [history, setHistory] = useState<Step[]>([]);
  const [result, setResult] = useState<string>("");
  const [highlight, setHighlight] = useState<number | null>(null);
  const [listening, setListening] = useState(false);
  const [heard, setHeard] = useState("");
  const [voiceError, setVoiceError] = useState("");
  const [voiceSupported] = useState(() => getRecognitionCtor() !== null);

  // Bolne ke handler ko hamesha taaza state chahiye, isliye ref se.
  const ampsRef = useRef(amps);
  ampsRef.current = amps;
  const listeningRef = useRef(false);
  const speakingRef = useRef(false);

  const say = (text: string) => {
    setResult(text);
    speakingRef.current = true;
    speak(text);
    // Awaaz khatam hone ka thik pata nahi, isliye thodi der baad mic phir sunne lagta hai.
    window.setTimeout(() => {
      speakingRef.current = false;
    }, 1500);
  };

  const apply = (step: Step) => {
    const cur = ampsRef.current;
    let next = cur;
    if (step.kind === "cnot") next = applyCnot(cur, step.c, step.t);
    else if (step.kind === "gate") next = applyOne(cur, step.name, step.q);
    setAmps(next);
    setHistory((h) => [...h, step]);
    setHighlight(null);
    return next;
  };

  const measure = () => {
    const cur = ampsRef.current;
    const r = Math.random();
    let acc = 0;
    let pick = 0;
    for (let k = 0; k < 4; k++) {
      acc += prob(cur[k] ?? ZERO);
      pick = k;
      if (r < acc) break;
    }
    const collapsed: Amps = [ZERO, ZERO, ZERO, ZERO];
    collapsed[pick] = [1, 0];
    setAmps(collapsed);
    setHistory((h) => [...h, { kind: "measure", outcome: pick }]);
    setHighlight(pick);
    const msg = `मापा गया परिणाम: |${bitLabel(pick)}⟩ (A=${pick & 1}, B=${(pick >> 1) & 1}). अब अवस्था इसी पर टिक गई है।`;
    setResult(msg);
    return msg;
  };

  const reset = () => {
    setAmps(initial());
    setHistory([]);
    setResult("");
    setHighlight(null);
  };

  const bell = () => {
    const s = applyCnot(applyOne(initial(), "H", 0), 0, 1);
    setAmps(s);
    setHistory([{ kind: "gate", name: "H", q: 0 }, { kind: "cnot", c: 0, t: 1 }]);
    setHighlight(null);
    const msg = "Bell state तैयार है: |00⟩ और |11⟩ बराबर संभावना पर। मापें और कई बार देखें।";
    setResult(msg);
    return msg;
  };

  // Ek command chalao, aur jo hua use screen aur awaaz dono par dikhao.
  const runCommand = (cmd: VoiceCommand) => {
    let msg = "";
    if (cmd.kind === "gate") {
      let next = ampsRef.current;
      for (const q of cmd.qs) {
        next = applyOne(next, cmd.name, q);
        ampsRef.current = next;
        setHistory((h) => [...h, { kind: "gate", name: cmd.name, q }]);
      }
      setAmps(next);
      setHighlight(null);
      const who = cmd.qs.length === 2 ? "A और B" : QUBIT_NAMES[cmd.qs[0] ?? 0];
      msg = `${who} पर ${cmd.name} लगाया। ${spokenState(next)}`;
      setResult(msg);
    } else if (cmd.kind === "cnot") {
      const next = apply({ kind: "cnot", c: cmd.c, t: cmd.t });
      msg = `CNOT लगाया, ${QUBIT_NAMES[cmd.c]} नियंत्रक और ${QUBIT_NAMES[cmd.t]} लक्ष्य। ${spokenState(next)}`;
      setResult(msg);
    } else if (cmd.kind === "measure") {
      msg = measure();
    } else if (cmd.kind === "reset") {
      reset();
      msg = "अवस्था रीसेट हो गई। दोनों qubit 0 पर हैं।";
      setResult(msg);
    } else if (cmd.kind === "bell") {
      msg = bell();
    } else {
      msg = spokenState(ampsRef.current) || "अभी कोई अवस्था नहीं है।";
      setResult(msg);
    }
    say(msg);
  };

  // Bolne ka engine: sirf jab button on ho. Chrome kabhi-kabhi ruk jaata hai, to dobara shuru karte hain.
  useEffect(() => {
    if (!listening) return;
    const Ctor = getRecognitionCtor();
    if (!Ctor) return;
    const rec = new Ctor();
    rec.lang = "hi-IN";
    rec.continuous = true;
    rec.interimResults = true;

    rec.onresult = (e) => {
      if (speakingRef.current) return;
      let interim = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const r = e.results[i];
        if (!r) continue;
        const t = r[0].transcript;
        if (r.isFinal) {
          setHeard(t);
          const cmd = parseVoiceCommand(t);
          if (cmd) {
            runCommand(cmd);
          } else {
            say("समझ नहीं आया। फिर से बोलिए, जैसे A पर H या measure करो।");
          }
        } else {
          interim += t;
        }
      }
      if (interim) setHeard(interim);
    };
    rec.onerror = (e) => {
      if (e.error === "not-allowed" || e.error === "service-not-allowed") {
        listeningRef.current = false;
        setListening(false);
        setVoiceError("माइक्रोफ़ोन की अनुमति नहीं मिली। browser की settings में माइक्रोफ़ोन चालू करें।");
      }
    };
    rec.onend = () => {
      if (listeningRef.current) {
        try {
          rec.start();
        } catch {
          listeningRef.current = false;
          setListening(false);
        }
      }
    };

    listeningRef.current = true;
    setVoiceError("");
    try {
      rec.start();
    } catch {
      listeningRef.current = false;
      setListening(false);
    }
    return () => {
      listeningRef.current = false;
      rec.onend = null;
      try {
        rec.stop();
      } catch {
        // Pehle se band ho to theek hai.
      }
    };
    // runCommand ref ke zariye taaza state padhta hai, isliye dependency nahi chahiye.
  }, [listening]);

  const toggleVoice = () => {
    if (listening) {
      setListening(false);
      setHeard("");
    } else {
      setListening(true);
    }
  };

  const gate = (name: GateName, q: number) => () => apply({ kind: "gate", name, q });
  const cnot = (c: number, t: number) => () => apply({ kind: "cnot", c, t });

  const gateRow = (q: number) => (
    <div className="sim-gates">
      <span className="sim-gates-label">{QUBIT_NAMES[q]} पर</span>
      {(["H", "X", "Z", "S"] as const).map((g) => (
        <button key={g} type="button" onClick={gate(g, q)}>{g}</button>
      ))}
    </div>
  );

  return (
    <div className="sim">
      <main className="sim-main">
        <header className="sim-head">
          <Link to="/chat" className="sim-back">← चैट पर लौटें</Link>
          <p className="sim-kicker">क्वांटम सिम्युलेटर · छात्रों के लिए</p>
          <h1>Qubit Lab</h1>
          <p className="sim-muted">दो qubit (A और B) हैं। बोलकर चलाइए या बटन दबाइए। शुरू में दोनों 0 पर हैं।</p>
        </header>

        <section className="sim-card sim-voice">
          <div className="sim-state-head">
            <div>
              <h2>बोलकर चलाएँ</h2>
              <p className="sim-muted sim-small">
                {voiceSupported
                  ? "बटन दबाकर बोलिए। हर बोली गई बात पर सिम्युलेटर तुरंत चलेगा और नतीजा बोलकर सुनाएगा।"
                  : "इस browser में बोलने की सुविधा नहीं है। नीचे के बटन इस्तेमाल करें। Chrome या Edge में यह चलती है।"}
              </p>
            </div>
            {voiceSupported && (
              <button
                type="button"
                className={listening ? "sim-mic sim-mic-on" : "sim-mic"}
                onClick={toggleVoice}
                aria-pressed={listening}
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                  <rect x="9" y="3" width="6" height="11" rx="3" />
                  <path d="M5 11a7 7 0 0 0 14 0M12 18v3" />
                </svg>
                {listening ? "सुन रहा हूँ… (बंद करें)" : "बोलें"}
              </button>
            )}
          </div>
          {listening && <p className="sim-heard" aria-live="polite">सुना: {heard || "…"}</p>}
          {voiceError && <p className="sim-warn">{voiceError}</p>}
          <p className="sim-small sim-muted">
            ऐसे बोलें: "A पर H", "B पर X", "दोनों पर S", "A से B CNOT", "measure करो", "Bell state बनाओ", "reset", "अवस्था बताओ"।
          </p>
        </section>

        <section className="sim-card">
          <h2>1. कदम चुनें (Gates)</h2>
          {gateRow(0)}
          {gateRow(1)}
          <div className="sim-gates">
            <span className="sim-gates-label">दोनों के बीच</span>
            <button type="button" className="sim-teal" onClick={cnot(0, 1)}>CNOT: A नियंत्रक, B लक्ष्य</button>
            <button type="button" className="sim-teal" onClick={cnot(1, 0)}>CNOT: B नियंत्रक, A लक्ष्य</button>
          </div>
        </section>

        <section className="sim-card">
          <div className="sim-state-head">
            <div>
              <h2>2. अवस्था (State)</h2>
              <p className="sim-muted sim-small">हर पंक्ति एक संभावित परिणाम है। % संभावना है।</p>
            </div>
            <div className="sim-actions">
              <button type="button" className="sim-primary" onClick={() => say(measure())}>मापें (Measure)</button>
              <button type="button" onClick={reset}>रीसेट</button>
            </div>
          </div>
          <div className="sim-table-wrap">
            <table className="sim-table">
              <caption className="sim-sr">क्वांटम अवस्था</caption>
              <thead>
                <tr><th scope="col">परिणाम (A B)</th><th scope="col">Amplitude</th><th scope="col">संभावना</th><th scope="col">बार</th></tr>
              </thead>
              <tbody>
                {amps.map((a, k) => {
                  const p = prob(a);
                  return (
                    <tr key={k} className={highlight === k ? "sim-hl" : undefined}>
                      <td>|{bitLabel(k)}⟩</td>
                      <td>{fmtAmp(a)}</td>
                      <td>{(p * 100).toFixed(1)}%</td>
                      <td><div className="sim-bar-track"><div className="sim-bar" style={{ width: `${(p * 100).toFixed(1)}%` }} /></div></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p className="sim-result" aria-live="polite">{result}</p>
          <p className="sim-log">
            {history.length ? "कदम: " + history.map(stepText).join("  →  ") : "कोई गेट नहीं लगा। अवस्था |00⟩ है।"}
          </p>
        </section>

        <section className="sim-card">
          <h2>3. सीधा प्रयोग: Bell State (उलझाव)</h2>
          <p className="sim-muted">एक बटन से पूरा प्रयोग: पहले A पर H, फिर A नियंत्रक और B लक्ष्य पर CNOT।</p>
          <div className="sim-actions" style={{ marginTop: 10 }}>
            <button type="button" className="sim-primary" onClick={() => say(bell())}>Bell state बनाएँ</button>
          </div>
          <ol className="sim-muted sim-small">
            <li>H से A दो अवस्थाओं का मिश्रण बनता है (आधा 0, आधा 1)।</li>
            <li>CNOT से B, A के साथ बँध जाता है। अब सिर्फ़ 00 और 11 बचते हैं।</li>
            <li>मापने पर दोनों हमेशा एक जैसे निकलते हैं, भले ही पहले से तय न हों। यही उलझाव (entanglement) है।</li>
          </ol>
        </section>

        <section className="sim-card">
          <h2>समझने की मूल बातें</h2>
          <ul className="sim-muted sim-small">
            <li><strong>Qubit</strong> एक साथ 0 और 1 दोनों का मिश्रण हो सकता है। Amplitude का वर्ग संभावना देता है।</li>
            <li><strong>Measure</strong> करने पर अवस्था एक परिणाम पर टिक जाती है, मिश्रण खत्म हो जाता है।</li>
            <li><strong>H</strong> मिश्रण बनाता है, <strong>X</strong> उलटता है। <strong>Z</strong> और <strong>S</strong> फेज़ बदलते हैं, जो मापने पर सीधे नहीं दिखता।</li>
            <li>असली क्वांटम कंप्यूटर में सैकड़ों qubit होते हैं। यहाँ सिर्फ़ दो हैं।</li>
          </ul>
        </section>

        <p className="sim-note">यह शिक्षा के लिए है। असली हार्डवेयर पर noise की वजह से नतीजे थोड़े अलग हो सकते हैं।</p>
      </main>
    </div>
  );
}
