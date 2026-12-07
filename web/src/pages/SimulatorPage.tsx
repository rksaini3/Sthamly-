// Qubit Lab: do qubit ka chhota quantum simulator, chhatron ke liye.
// Sab kuch browser mein chalta hai. Server ya login ki zaroorat nahi.
// Sidebar ke "Simulator" link se khulta hai (/simulator).

import { useState } from "react";
import { Link } from "react-router-dom";
import "./SimulatorPage.css";

type Complex = [number, number];
type Amps = [Complex, Complex, Complex, Complex];

const S = Math.SQRT1_2;
const ZERO: Complex = [0, 0];
const GATES: Record<"H" | "X" | "Z" | "S", [[Complex, Complex], [Complex, Complex]]> = {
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

// Index ke bits: bit0 = A, bit1 = B. Label "AB" bit order mein.
const bitLabel = (k: number) => `${k & 1}${(k >> 1) & 1}`;

function applyOne(s: Amps, name: keyof typeof GATES, q: number): Amps {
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

type Step = { kind: "gate"; name: keyof typeof GATES; q: number } | { kind: "cnot"; c: number; t: number } | { kind: "measure"; outcome: number };

function stepText(s: Step): string {
  if (s.kind === "measure") return `मापा (Measure): |${bitLabel(s.outcome)}⟩`;
  if (s.kind === "cnot") return `CNOT (${QUBIT_NAMES[s.c]}→${QUBIT_NAMES[s.t]})`;
  return `${s.name} on ${QUBIT_NAMES[s.q]}`;
}

export function SimulatorPage() {
  const [amps, setAmps] = useState<Amps>(initial);
  const [history, setHistory] = useState<Step[]>([]);
  const [result, setResult] = useState<string>("");
  const [highlight, setHighlight] = useState<number | null>(null);

  const apply = (step: Step) => {
    setAmps((s) => {
      if (step.kind === "cnot") return applyCnot(s, step.c, step.t);
      if (step.kind === "gate") return applyOne(s, step.name, step.q);
      return s;
    });
    setHistory((h) => [...h, step]);
    setResult("");
    setHighlight(null);
  };

  const measure = () => {
    const r = Math.random();
    let acc = 0;
    let pick = 0;
    for (let k = 0; k < 4; k++) {
      acc += prob(amps[k] ?? ZERO);
      pick = k;
      if (r < acc) break;
    }
    const collapsed: Amps = [ZERO, ZERO, ZERO, ZERO];
    collapsed[pick] = [1, 0];
    setAmps(collapsed);
    setHistory((h) => [...h, { kind: "measure", outcome: pick }]);
    setHighlight(pick);
    setResult(`मापा गया परिणाम: |${bitLabel(pick)}⟩ (A=${pick & 1}, B=${(pick >> 1) & 1}). अब अवस्था इसी पर टिक गई है।`);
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
    setResult("Bell state तैयार है: |00⟩ और |11⟩ बराबर संभावना पर। मापें और कई बार देखें।");
    setHighlight(null);
  };

  const gate = (name: keyof typeof GATES, q: number) => () => apply({ kind: "gate", name, q });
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
          <p className="sim-muted">दो qubit (A और B) हैं। गेट दबाइए और देखिए अवस्था कैसे बदलती है। शुरू में दोनों 0 पर हैं।</p>
        </header>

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
              <button type="button" className="sim-primary" onClick={measure}>मापें (Measure)</button>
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
            <button type="button" className="sim-primary" onClick={bell}>Bell state बनाएँ</button>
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
