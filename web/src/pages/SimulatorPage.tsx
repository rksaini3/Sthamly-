// Qubit Lab: do qubit ka chhota quantum simulator, chhatron ke liye.
// Sab kuch browser mein chalta hai. Server ya login ki zaroorat nahi.
// Sidebar ke "Simulator" link se khulta hai (/simulator).
// Teen tarike se banao: bolkar (live speech), likhkar (text box), dikhkar (sarkit mein gate jodo/hatao).
// Teeno ek hi sarkit par chalte hain: sarkit = kadmon ki list, aur avastha usi se har baar dobara banti hai.

import { useEffect, useRef, useState } from "react";
import type { FormEvent, ReactElement } from "react";
import { Link } from "react-router-dom";
import "./SimulatorPage.css";

type Complex = [number, number];
type Amps = [Complex, Complex, Complex, Complex];
type GateName = "H" | "X" | "Z" | "S";

type Step =
  | { kind: "gate"; name: GateName; q: number }
  | { kind: "cnot"; c: number; t: number }
  | { kind: "measure"; outcome?: number };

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

// Measure: sirf ek basis avastha bachti hai. Agar stored parinam ki sambhavna ab zero hai
// (kadam badalne ki wajah se), to sabse zyada sambhav parinam le lete hain.
function collapse(s: Amps, outcome: number): Amps {
  let target = outcome;
  if (prob(s[outcome] ?? ZERO) < 1e-12) {
    let best = 0;
    for (let k = 1; k < 4; k++) if (prob(s[k] ?? ZERO) > prob(s[best] ?? ZERO)) best = k;
    target = best;
  }
  const out: Amps = [ZERO, ZERO, ZERO, ZERO];
  out[target] = [1, 0];
  return out;
}

function sampleOutcome(s: Amps): number {
  const r = Math.random();
  let acc = 0;
  let pick = 0;
  for (let k = 0; k < 4; k++) {
    acc += prob(s[k] ?? ZERO);
    pick = k;
    if (r < acc) break;
  }
  return pick;
}

// Sarkit ke sab kadam ek ke baad ek lagakar aakhri avastha.
function replay(steps: Step[]): Amps {
  let s = initial();
  for (const st of steps) {
    if (st.kind === "gate") s = applyOne(s, st.name, st.q);
    else if (st.kind === "cnot") s = applyCnot(s, st.c, st.t);
    else s = collapse(s, st.outcome ?? 0);
  }
  return s;
}

const fmt = (x: number) => (Math.abs(x) < 0.0005 ? "0.000" : x.toFixed(3));
function fmtAmp(a: Complex): string {
  if (a[0] === 0 && a[1] === 0) return "0";
  if (a[1] === 0) return fmt(a[0]);
  if (a[0] === 0) return `${fmt(a[1])}i`;
  return `${fmt(a[0])} ${a[1] < 0 ? "−" : "+"} ${fmt(Math.abs(a[1]))}i`;
}

function stepText(s: Step): string {
  if (s.kind === "measure") return s.outcome === undefined ? "मापा (Measure)" : `मापा (Measure): |${bitLabel(s.outcome)}⟩`;
  if (s.kind === "cnot") return `CNOT (${QUBIT_NAMES[s.c]}→${QUBIT_NAMES[s.t]})`;
  return `${s.name} on ${QUBIT_NAMES[s.q]}`;
}

// ---- Bolne aur likhne ke command ----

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

// Bolne ya likhne ka text samajhta hai. Samajh na aaye to null.
export function parseVoiceCommand(raw: string): VoiceCommand | null {
  const text = raw.toLowerCase().replace(/[.,!?।]/g, " ").replace(/\s+/g, " ").trim();
  if (!text) return null;
  const tokens = text.split(" ");
  const has = (words: string[]) => words.some((w) => text.includes(w));

  if (has(["measure", "मापो", "मापें", "मापिए", "नापो", "मापना"])) return { kind: "measure" };
  if (has(["reset", "रीसेट", "दोबारा", "फिर से शुरू"])) return { kind: "reset" };
  if (has(["bell", "बेल"])) return { kind: "bell" };

  const qubitOrder: number[] = [];
  for (const tok of tokens) {
    if (QA.includes(tok)) qubitOrder.push(0);
    else if (QB.includes(tok)) qubitOrder.push(1);
  }

  if (has(["cnot", "सीएनओटी", "सीनॉट", "सीएनॉट", "कनॉट"])) {
    if (qubitOrder.length < 2) return null;
    // Jo pehle bola gaya, wahi control.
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

// Avastha ki seedhi Hinglish summary, bolne aur padhne ke liye.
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

// Palette mein jo gate/CNOT/measure dikhte hain.
const PALETTE_SINGLE: Step[] = [
  { kind: "gate", name: "H", q: 0 },
  { kind: "gate", name: "X", q: 0 },
  { kind: "gate", name: "Z", q: 0 },
  { kind: "gate", name: "S", q: 0 },
  { kind: "gate", name: "H", q: 1 },
  { kind: "gate", name: "X", q: 1 },
  { kind: "gate", name: "Z", q: 1 },
  { kind: "gate", name: "S", q: 1 },
];
const PALETTE_CNOT: Step[] = [
  { kind: "cnot", c: 0, t: 1 },
  { kind: "cnot", c: 1, t: 0 },
];

const ROW_H = 48;
const PLUS_H = 28;

// ---- Live dikhawat: har qubit ka Bloch sphere ----
type Vec = { x: number; y: number; z: number };
const CX = 100, CY = 100, R = 64;

// Ek qubit ki avastha: poore system ko milakar us qubit ka reduced state (Bloch vector).
// Lambaai 1 ho to qubit "shuddh" (dusre se bandha nahi). Kam ho to vo dusre qubit se ulajha hai.
function blochOf(s: Amps, q: number): { v: Vec; p0: number; p1: number; len: number } {
  const o = 1 - q;
  const idx = (vq: number, vo: number) => (vq << q) | (vo << o);
  let r00 = 0, r11 = 0, re01 = 0, im01 = 0;
  for (let vo = 0; vo < 2; vo++) {
    const a = s[idx(0, vo)] ?? ZERO;
    const b = s[idx(1, vo)] ?? ZERO;
    r00 += prob(a);
    r11 += prob(b);
    // a * conj(b)
    re01 += a[0] * b[0] + a[1] * b[1];
    im01 += a[1] * b[0] - a[0] * b[1];
  }
  const v: Vec = { x: 2 * re01, y: -2 * im01, z: r00 - r11 };
  return { v, p0: r00, p1: r11, len: Math.hypot(v.x, v.y, v.z) };
}

// Gole ko ghumane ka hisaab: pehle Y-axis (yaw), phir X-axis (pitch) par ghumate hain.
// Screen par x-y dikhte hain, aur z gehraai hai (z > 0 matlab hamaari taraf, saamne).
type Rot = { x: number; y: number; z: number };
const rot = (v: Vec, yaw: number, pitch: number): Rot => {
  const cy = Math.cos(yaw), sy = Math.sin(yaw);
  const x1 = v.x * cy + v.z * sy;
  const z1 = -v.x * sy + v.z * cy;
  const y1 = v.y;
  const cp = Math.cos(pitch), sp = Math.sin(pitch);
  return { x: x1, y: y1 * cp - z1 * sp, z: y1 * sp + z1 * cp };
};
const toXY = (p: Rot) => ({ X: CX + R * p.x, Y: CY - R * p.y });

// Ek gol-rekha (great circle) ka raasta: saamne wala hissa aur peechhe wala hissa alag, taaki gehraai dikhe.
function ringPaths(fn: (t: number) => Vec, yaw: number, pitch: number): { front: string; back: string } {
  const N = 96;
  let front = "", back = "";
  let lastSide: "f" | "b" | null = null;
  for (let i = 0; i <= N; i++) {
    const p = rot(fn((i / N) * Math.PI * 2), yaw, pitch);
    const { X, Y } = toXY(p);
    const pt = `${X.toFixed(1)} ${Y.toFixed(1)}`;
    const side: "f" | "b" = p.z >= 0 ? "f" : "b";
    if (side === "f") front += (lastSide === "f" ? "L" : "M") + pt;
    else back += (lastSide === "b" ? "L" : "M") + pt;
    lastSide = side;
  }
  return { front, back };
}

const EQUATOR = (t: number): Vec => ({ x: Math.cos(t), y: Math.sin(t), z: 0 });
const MERIDIAN_XZ = (t: number): Vec => ({ x: Math.cos(t), y: 0, z: Math.sin(t) });
const MERIDIAN_YZ = (t: number): Vec => ({ x: 0, y: Math.cos(t), z: Math.sin(t) });

const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n));

type View = { yaw: number; pitch: number };

function BlochSphere({
  v,
  label,
  view,
  onView,
}: {
  v: Vec;
  label: string;
  view: View;
  onView: (next: View) => void;
}) {
  const lineRef = useRef<SVGLineElement | null>(null);
  const dotRef = useRef<SVGCircleElement | null>(null);
  const cur = useRef<Vec>({ x: 0, y: 0, z: 1 });
  const drag = useRef<{ x: number; y: number; yaw: number; pitch: number } | null>(null);
  const { x: vx, y: vy, z: vz } = v;
  const { yaw, pitch } = view;

  // Naya nateeja aate hi, aur ghumane par, tir dheere-dheere sahi jagah jaata hai.
  useEffect(() => {
    let raf = 0;
    const tick = () => {
      const c = cur.current;
      c.x += (vx - c.x) * 0.2;
      c.y += (vy - c.y) * 0.2;
      c.z += (vz - c.z) * 0.2;
      const { X, Y } = toXY(rot(c, yaw, pitch));
      lineRef.current?.setAttribute("x2", X.toFixed(2));
      lineRef.current?.setAttribute("y2", Y.toFixed(2));
      dotRef.current?.setAttribute("cx", X.toFixed(2));
      dotRef.current?.setAttribute("cy", Y.toFixed(2));
      const d = Math.abs(vx - c.x) + Math.abs(vy - c.y) + Math.abs(vz - c.z);
      if (d > 0.002) raf = requestAnimationFrame(tick);
      else cur.current = { x: vx, y: vy, z: vz };
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [vx, vy, vz, yaw, pitch]);

  const equator = ringPaths(EQUATOR, yaw, pitch);
  const mxz = ringPaths(MERIDIAN_XZ, yaw, pitch);
  const myz = ringPaths(MERIDIAN_YZ, yaw, pitch);

  const axisLabels: { t: string; v: Vec }[] = [
    { t: "|0⟩", v: { x: 0, y: 0, z: 1 } },
    { t: "|1⟩", v: { x: 0, y: 0, z: -1 } },
    { t: "|+⟩", v: { x: 1, y: 0, z: 0 } },
    { t: "|−⟩", v: { x: -1, y: 0, z: 0 } },
    { t: "|+i⟩", v: { x: 0, y: 1, z: 0 } },
    { t: "|−i⟩", v: { x: 0, y: -1, z: 0 } },
  ];

  const onDown = (e: React.PointerEvent<SVGSVGElement>) => {
    drag.current = { x: e.clientX, y: e.clientY, yaw, pitch };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const onMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const d = drag.current;
    if (!d) return;
    onView({
      yaw: d.yaw + (e.clientX - d.x) * 0.01,
      pitch: clamp(d.pitch + (e.clientY - d.y) * 0.01, -1.4, 1.4),
    });
  };
  const onUp = () => {
    drag.current = null;
  };

  return (
    <svg
      viewBox="0 0 200 200"
      className="bl-svg"
      role="img"
      aria-label={`${label} का 3D Bloch sphere। खींचकर घुमाएँ।`}
      onPointerDown={onDown}
      onPointerMove={onMove}
      onPointerUp={onUp}
      onPointerCancel={onUp}
    >
      <defs>
        <radialGradient id="bl-grad" cx="38%" cy="34%" r="70%">
          <stop offset="0%" className="bl-g0" />
          <stop offset="100%" className="bl-g1" />
        </radialGradient>
      </defs>
      <circle cx={CX} cy={CY} r={R} fill="url(#bl-grad)" className="bl-ball" />
      <path d={mxz.back} className="bl-ring-back" />
      <path d={myz.back} className="bl-ring-back" />
      <path d={equator.back} className="bl-ring-back" />
      <path d={equator.front} className="bl-ring" />
      <path d={mxz.front} className="bl-ring" />
      <path d={myz.front} className="bl-ring" />
      {axisLabels.map((a) => {
        const p = rot(a.v, yaw, pitch);
        const { X, Y } = toXY({ x: p.x * 1.14, y: p.y * 1.14, z: p.z });
        const front = p.z >= 0;
        return (
          <text
            key={a.t}
            x={X}
            y={Y + 4}
            textAnchor="middle"
            className="bl-lbl"
            style={{ opacity: front ? 1 : 0.4 }}
          >
            {a.t}
          </text>
        );
      })}
      <line ref={lineRef} x1={CX} y1={CY} x2={CX} y2={CY - R} className="bl-vec" />
      <circle ref={dotRef} cx={CX} cy={CY - R} r={5} className="bl-dot" />
    </svg>
  );
}

export function SimulatorPage() {
  const [circuit, setCircuit] = useState<Step[]>([]);
  const [armed, setArmed] = useState<Step | null>(null);
  const [result, setResult] = useState<string>("");
  const [listening, setListening] = useState(false);
  const [heard, setHeard] = useState("");
  const [voiceError, setVoiceError] = useState("");
  const [textValue, setTextValue] = useState("");
  const [voiceSupported] = useState(() => getRecognitionCtor() !== null);
  const [view, setView] = useState<View>({ yaw: 0.6, pitch: 0.35 });

  // Handlers ko hamesha taaza sarkit chahiye, isliye ref se.
  const circuitRef = useRef<Step[]>(circuit);
  const listeningRef = useRef(false);
  const speakingRef = useRef(false);

  const commit = (next: Step[]) => {
    circuitRef.current = next;
    setCircuit(next);
  };

  const say = (text: string) => {
    setResult(text);
    speakingRef.current = true;
    speak(text);
    // Awaaz khatam hone ka thik pata nahi, isliye thodi der baad mic phir sunne lagta hai.
    window.setTimeout(() => {
      speakingRef.current = false;
    }, 1500);
  };

  // Sarkit mein kadam jodo. Measure ka parinam abhi ki avastha se tay hota hai.
  const insertAt = (index: number, step: Step) => {
    const cur = circuitRef.current;
    const idx = Math.max(0, Math.min(index, cur.length));
    let s: Step = step;
    if (step.kind === "measure") {
      s = { kind: "measure", outcome: sampleOutcome(replay(cur.slice(0, idx))) };
    }
    commit([...cur.slice(0, idx), s, ...cur.slice(idx)]);
  };

  const removeAt = (index: number) => {
    commit(circuitRef.current.filter((_, k) => k !== index));
    setResult("कदम हटाया गया। अवस्था दोबारा बनी।");
  };

  const reset = () => {
    commit([]);
    setArmed(null);
  };

  // Palette ka button: sarkit ke aakhir mein jodta hai aur chuna hua bhi rakhta hai.
  const addPalette = (step: Step) => {
    insertAt(circuitRef.current.length, step);
    setArmed(step);
    const end = replay(circuitRef.current);
    setResult(`${stepText(circuitRef.current[circuitRef.current.length - 1] ?? step)} जोड़ा। ${spokenState(end)}`);
  };

  // Sarkit ke kisi khaane par "+" : chuna hua gate yahan dalta hai.
  const insertArmedAt = (index: number) => {
    if (!armed) {
      setResult("पहले कोई गेट या CNOT चुनें, फिर यहाँ "+" दबाएँ।");
      return;
    }
    insertAt(index, armed);
    setResult(`${stepText(armed)} यहाँ जोड़ा गया। ${spokenState(replay(circuitRef.current))}`);
  };

  // Bolne ya likhne ka command chalao, aur jo hua uska message do.
  const runCommand = (cmd: VoiceCommand): string => {
    const endCount = () => circuitRef.current.length;
    if (cmd.kind === "gate") {
      for (const q of cmd.qs) insertAt(endCount(), { kind: "gate", name: cmd.name, q });
      const who = cmd.qs.length === 2 ? "A और B" : QUBIT_NAMES[cmd.qs[0] ?? 0];
      return `${who} पर ${cmd.name} जोड़ा। ${spokenState(replay(circuitRef.current))}`;
    }
    if (cmd.kind === "cnot") {
      insertAt(endCount(), { kind: "cnot", c: cmd.c, t: cmd.t });
      return `CNOT जोड़ा: ${QUBIT_NAMES[cmd.c]} नियंत्रक, ${QUBIT_NAMES[cmd.t]} लक्ष्य। ${spokenState(replay(circuitRef.current))}`;
    }
    if (cmd.kind === "measure") {
      insertAt(endCount(), { kind: "measure" });
      const last = circuitRef.current[circuitRef.current.length - 1];
      const o = last && last.kind === "measure" ? last.outcome ?? 0 : 0;
      return `मापा गया परिणाम: |${bitLabel(o)}⟩ (A=${o & 1}, B=${(o >> 1) & 1}). अब अवस्था इसी पर टिक गई है।`;
    }
    if (cmd.kind === "reset") {
      reset();
      return "सर्किट खाली हो गया। दोनों qubit 0 पर हैं।";
    }
    if (cmd.kind === "bell") {
      commit([{ kind: "gate", name: "H", q: 0 }, { kind: "cnot", c: 0, t: 1 }]);
      return "Bell state तैयार है: |00⟩ और |11⟩ बराबर संभावना पर। मापें और कई बार देखें।";
    }
    return spokenState(replay(circuitRef.current)) || "अभी कोई कदम नहीं है।";
  };

  const runVoice = (cmd: VoiceCommand) => say(runCommand(cmd));

  const submitText = (e: FormEvent) => {
    e.preventDefault();
    const cmd = parseVoiceCommand(textValue);
    if (!cmd) {
      setResult("समझ नहीं आया। जैसे लिखें: A पर H, A से B CNOT, measure, Bell state।");
      return;
    }
    setResult(runCommand(cmd));
    setTextValue("");
  };

  // Bolne ka engine: sirf jab button on ho. Chrome kabhi-kabhi ruk jaata hai, to dobara shuru karte hain.
  const runVoiceRef = useRef(runVoice);
  runVoiceRef.current = runVoice;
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
          if (cmd) runVoiceRef.current(cmd);
          else say("समझ नहीं आया। फिर से बोलिए, जैसे A पर H या measure करो।");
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
  }, [listening]);

  const toggleVoice = () => {
    if (listening) {
      setListening(false);
      setHeard("");
    } else {
      setListening(true);
    }
  };

  // ---- Dikhne wala sarkit ----
  const end = replay(circuit);
  const lastStep = circuit[circuit.length - 1];
  const highlight = lastStep && lastStep.kind === "measure" && lastStep.outcome !== undefined ? lastStep.outcome : null;

  // Har kadam ke aage ek "+" khaana, aur aakhir mein bhi. Beech mein kadam, har kadam ka ek column.
  const columns: ReactElement[] = [];
  for (let i = 0; i <= circuit.length; i++) {
    columns.push(
      <div className="circ-col circ-slot-col" key={`slot-${i}`}>
        <button
          type="button"
          className="circ-plus"
          onClick={() => insertArmedAt(i)}
          aria-label={`यहाँ कदम जोड़ें (जगह ${i + 1})`}
          title="यहाँ जोड़ें"
        >
          +
        </button>
        <div className="circ-cell" />
        <div className="circ-cell" />
      </div>
    );
    const step = circuit[i];
    if (step) {
      columns.push(
        <div className="circ-col" key={`step-${i}`}>
          <div className="circ-top" />
          {[0, 1].map((qubit) => (
            <div className="circ-cell" key={qubit}>
              {step.kind === "gate" && step.q === qubit && <span className="circ-gate">{step.name}</span>}
              {step.kind === "cnot" && step.c === qubit && <span className="circ-dot" aria-label="नियंत्रक" />}
              {step.kind === "cnot" && step.t === qubit && <span className="circ-target" aria-label="लक्ष्य">⊕</span>}
              {step.kind === "measure" && <span className="circ-meter">M</span>}
            </div>
          ))}
          {step.kind === "cnot" && <span className="circ-conn" style={{ top: PLUS_H + ROW_H / 2, height: ROW_H }} />}
          <button type="button" className="circ-x" onClick={() => removeAt(i)} aria-label={`${i + 1} वाला कदम हटाएँ`}>
            हटाएँ
          </button>
        </div>
      );
    }
  }

  const gateBtn = (s: Step) => (
    <button
      key={JSON.stringify(s)}
      type="button"
      className={armed && JSON.stringify(armed) === JSON.stringify(s) ? "sim-pal sim-pal-on" : "sim-pal"}
      onClick={() => addPalette(s)}
    >
      {stepText(s)}
    </button>
  );

  return (
    <div className="sim">
      <main className="sim-main">
        <header className="sim-head">
          <Link to="/chat" className="sim-back">← चैट पर लौटें</Link>
          <p className="sim-kicker">क्वांटम सिम्युलेटर · छात्रों के लिए</p>
          <h1>Qubit Lab</h1>
          <p className="sim-muted">दो qubit (A और B) हैं। बोलकर, लिखकर या दिखाकर (सर्किट में जोड़कर) चलाइए। शुरू में दोनों 0 पर हैं।</p>
        </header>

        <section className="sim-live" aria-label="लाइव दृश्य">
          <div className="sim-live-head">
            <h2>लाइव दृश्य</h2>
            <span className="sim-live-dot">● लाइव</span>
          </div>
          <div className="sim-live-grid">
            {[0, 1].map((q) => {
              const b = blochOf(end, q);
              const ent = b.len < 0.99;
              return (
                <div className="sim-qcard" key={q}>
                  <p className="sim-qname">qubit {QUBIT_NAMES[q]}</p>
                  <BlochSphere v={b.v} label={`qubit ${QUBIT_NAMES[q]}`} view={view} onView={setView} />
                  <div className="sim-bars">
                    <div className="sim-barrow">
                      <span>|0⟩</span>
                      <div className="sim-bar-track"><div className="sim-bar" style={{ width: `${(b.p0 * 100).toFixed(1)}%` }} /></div>
                      <span>{Math.round(b.p0 * 100)}%</span>
                    </div>
                    <div className="sim-barrow">
                      <span>|1⟩</span>
                      <div className="sim-bar-track"><div className="sim-bar" style={{ width: `${(b.p1 * 100).toFixed(1)}%` }} /></div>
                      <span>{Math.round(b.p1 * 100)}%</span>
                    </div>
                  </div>
                  <span className={ent ? "sim-tag sim-tag-ent" : "sim-tag"}>
                    {ent ? "उलझा हुआ (दूसरे qubit से बँधा)" : "अलग, स्वतंत्र"}
                  </span>
                </div>
              );
            })}
          </div>
          <p className="sim-small sim-muted">
            गोले को माउस या उँगली से खींचकर घुमाइए। पीछे का हिस्सा धुंधला दिखता है। ऊपर |0⟩, नीचे |1⟩, दाएँ |+⟩, बाएँ |−⟩ है। तीर बाहर की सतह पर हो तो qubit शुद्ध है। तीर बीच में सिमट जाए तो वह दूसरे qubit से उलझा है।
          </p>
        </section>

        <section className="sim-card sim-voice">
          <div className="sim-state-head">
            <div>
              <h2>बोलकर चलाएँ</h2>
              <p className="sim-muted sim-small">
                {voiceSupported
                  ? "बटन दबाकर बोलिए। हर बात पर कदम जुड़ेगा और नतीजा बोलकर सुनाया जाएगा।"
                  : "इस browser में बोलने की सुविधा नहीं है। लिखकर या नीचे के बटन इस्तेमाल करें। Chrome या Edge में यह चलती है।"}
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
        </section>

        <section className="sim-card">
          <h2>लिखकर चलाएँ</h2>
          <form className="sim-form" onSubmit={submitText}>
            <input
              className="sim-input"
              type="text"
              value={textValue}
              onChange={(e) => setTextValue(e.target.value)}
              placeholder="जैसे: A पर H, A से B CNOT, measure करो"
              aria-label="सिम्युलेटर को लिखकर आदेश दें"
              enterKeyHint="send"
            />
            <button type="submit" className="sim-primary" disabled={!textValue.trim()}>चलाएँ</button>
          </form>
          <p className="sim-small sim-muted">
            बोलने या लिखने के शब्द एक जैसे हैं: "A पर H", "B पर X", "दोनों पर S", "A से B CNOT", "measure करो", "Bell state बनाओ", "reset", "अवस्था बताओ"।
          </p>
        </section>

        <section className="sim-card">
          <h2>दिखाकर बनाएँ (सर्किट)</h2>
          <p className="sim-muted sim-small">नीचे से कोई गेट चुनिए, वह सर्किट के आखिर में जुड़ जाएगा। किसी "+" पर दबाने से चुना हुआ गेट वहाँ आएगा। "हटाएँ" से कदम निकलेगा।</p>

          <div className="sim-pal-group" aria-label="गेट चुनें">
            <span className="sim-gates-label">A पर</span>
            {PALETTE_SINGLE.filter((s) => s.kind === "gate" && s.q === 0).map(gateBtn)}
          </div>
          <div className="sim-pal-group">
            <span className="sim-gates-label">B पर</span>
            {PALETTE_SINGLE.filter((s) => s.kind === "gate" && s.q === 1).map(gateBtn)}
          </div>
          <div className="sim-pal-group">
            <span className="sim-gates-label">दोनों के बीच</span>
            {PALETTE_CNOT.map(gateBtn)}
            {gateBtn({ kind: "measure" })}
          </div>

          <p className="sim-small sim-muted" style={{ margin: "8px 0 0" }}>
            चुना गया: {armed ? stepText(armed) : "कुछ नहीं"}
          </p>

          <div className="circ-scroll" role="region" aria-label="सर्किट" tabIndex={0}>
            <div className="circ">
              <div className="circ-labels" aria-hidden="true">
                <span className="circ-label-top">A</span>
                <span className="circ-label-bot">B</span>
              </div>
              <div className="circ-track">{columns}</div>
            </div>
          </div>
          {circuit.length === 0 && <p className="sim-small sim-muted">अभी सर्किट खाली है। ऊपर से गेट चुनें।</p>}

          <div className="sim-actions" style={{ marginTop: 10 }}>
            <button type="button" className="sim-primary" onClick={() => addPalette({ kind: "measure" })}>मापें (Measure)</button>
            <button type="button" onClick={() => say(runCommand({ kind: "bell" }))}>Bell state बनाएँ</button>
            <button type="button" onClick={() => { reset(); setResult("सर्किट खाली हो गया। दोनों qubit 0 पर हैं।"); }}>रीसेट</button>
          </div>
        </section>

        <section className="sim-card">
          <h2>अवस्था (State)</h2>
          <p className="sim-muted sim-small">हर पंक्ति एक संभावित परिणाम है। % संभावना है।</p>
          <div className="sim-table-wrap">
            <table className="sim-table">
              <caption className="sim-sr">क्वांटम अवस्था</caption>
              <thead>
                <tr><th scope="col">परिणाम (A B)</th><th scope="col">Amplitude</th><th scope="col">संभावना</th><th scope="col">बार</th></tr>
              </thead>
              <tbody>
                {end.map((a, k) => {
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
            {circuit.length ? "कदम: " + circuit.map(stepText).join("  →  ") : "कोई गेट नहीं लगा। अवस्था |00⟩ है।"}
          </p>
        </section>

        <section className="sim-card">
          <h2>Bell State (उलझाव)</h2>
          <p className="sim-muted sim-small">पहले A पर H, फिर A नियंत्रक और B लक्ष्य पर CNOT। इससे सिर्फ़ 00 और 11 बचते हैं, और मापने पर दोनों हमेशा एक जैसे निकलते हैं। यही उलझाव (entanglement) है।</p>
        </section>

        <section className="sim-card">
          <h2>समझने की मूल बातें</h2>
          <ul className="sim-muted sim-small">
            <li><strong>Qubit</strong> एक साथ 0 और 1 दोनों का मिश्रण हो सकता है। Amplitude का वर्ग संभावना देता है।</li>
            <li><strong>Measure</strong> करने पर अवस्था एक परिणाम पर टिक जाती है, मिश्रण खत्म हो जाता है।</li>
            <li><strong>H</strong> मिश्रण बनाता है, <strong>X</strong> उलटता है। <strong>Z</strong> और <strong>S</strong> फेज़ बदलते हैं, जो मापने पर सीधे नहीं दिखता।</li>
            <li>सर्किट में कदम का क्रम मायने रखता है। पहले H, फिर X, और उल्टे क्रम में अलग नतीजा आता है।</li>
          </ul>
        </section>

        <p className="sim-note">यह शिक्षा के लिए है। असली हार्डवेयर पर noise की वजह से नतीजे थोड़े अलग हो सकते हैं।</p>
      </main>
    </div>
  );
}
