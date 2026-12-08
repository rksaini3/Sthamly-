// Sthamly AI web: sector-agnostic anumaan. Koi bhi numeric series (bikri, stock, kuch bhi) lo,
// teen simple tareeke chalao, pichhle hisse par backtest karke sabse kam galti wala chuno.
// Sab hisaab browser mein; server ko kuch nahi jaata. Ye jaadu nahi, sirf saaf, jaanchne layak anumaan hai.

export type Method = "naive" | "avg" | "trend";

export const MAX_POINTS = 60;
export const MIN_POINTS = 4;
export const MAX_HORIZON = 12;

export const METHOD_LABEL: Record<Method, string> = {
  naive: "पिछला आँकड़ा दोहराना",
  avg: "हाल के आँकड़ों का औसत",
  trend: "सीधी रेखा वाला रुझान",
};

// Barabar galti ho to pehle wala (sabse saada) tareeka rehta hai.
const ORDER: Method[] = ["naive", "avg", "trend"];

export interface SeriesParse {
  values: number[];
  errors: string[];
}

// Har line mein ek number, ya "नाम, संख्या" (aakhri number liya jaata hai). Khali line chhodi jaati hai.
export function parseSeries(text: string): SeriesParse {
  const values: number[] = [];
  const errors: string[] = [];
  const lines = text.split("\n").map((l) => l.trim()).filter((l) => l.length > 0);
  for (const line of lines) {
    const m = /(-?\d+(?:\.\d+)?)\s*$/.exec(line);
    if (m === null) {
      errors.push(`यह लाइन समझ नहीं आई: "${line}"`);
      continue;
    }
    values.push(Number(m[1]));
  }
  if (values.length > MAX_POINTS) {
    errors.push(`ज़्यादा से ज़्यादा ${MAX_POINTS} आँकड़े दें।`);
  }
  return { values: values.slice(0, MAX_POINTS), errors };
}

function predictOne(method: Method, train: number[], steps: number): number[] {
  const out: number[] = [];
  if (method === "naive") {
    const last = train[train.length - 1] ?? 0;
    for (let i = 0; i < steps; i++) out.push(last);
    return out;
  }
  if (method === "avg") {
    const k = Math.min(3, train.length);
    const tail = train.slice(train.length - k);
    const mean = tail.reduce((s, v) => s + v, 0) / k;
    for (let i = 0; i < steps; i++) out.push(mean);
    return out;
  }
  // trend: aakhri 12 aankdon par least squares seedhi rekha.
  const m = Math.min(train.length, 12);
  const ys = train.slice(train.length - m);
  const xMean = (m - 1) / 2;
  const yMean = ys.reduce((s, v) => s + v, 0) / m;
  let num = 0;
  let den = 0;
  for (let x = 0; x < m; x++) {
    num += (x - xMean) * ((ys[x] ?? 0) - yMean);
    den += (x - xMean) * (x - xMean);
  }
  const slope = den === 0 ? 0 : num / den;
  for (let i = 1; i <= steps; i++) {
    out.push(yMean + slope * (m - 1 + i - xMean));
  }
  return out;
}

export interface ForecastResult {
  method: Method;
  reason: string;
  next: number[];
  // Pichhle hisse par anumaan ki ausat galti (%). Asli aankde 0 ho to null.
  backtestMapePct: number | null;
  // Stock diye ho to kitne number ke baad stock khatam hone ka andesha. Nahi to null.
  stockOutAt: number | null;
}

export function forecast(values: number[], horizon: number, stock: number | null): ForecastResult | null {
  const n = values.length;
  if (n < MIN_POINTS) return null;
  const H = Math.max(1, Math.min(MAX_HORIZON, Math.floor(horizon)));
  const h = Math.max(1, Math.min(3, Math.floor(n / 3)));
  const trainAll = values.slice(0, n - h);
  const holdout = values.slice(n - h);

  let best: Method = ORDER[0] ?? "naive";
  let bestMae = Infinity;
  for (const method of ORDER) {
    const pred = predictOne(method, trainAll, h);
    const mae = holdout.reduce((s, a, i) => s + Math.abs(a - (pred[i] ?? 0)), 0) / h;
    if (mae < bestMae) {
      bestMae = mae;
      best = method;
    }
  }

  // Poore data par chuna hua tareeka aage chalao.
  let next = predictOne(best, values, H);
  // Agar sab aankde zero se upar ya barabar hain (jaise bikri), to anumaan ek dum negative na ho.
  if (values.every((v) => v >= 0)) next = next.map((v) => Math.max(0, v));

  // Backtest galti (%): sirf jahan asli aankda zero na ho.
  const bt = predictOne(best, trainAll, h);
  const pairs = holdout.map((a, i) => ({ a, f: bt[i] ?? 0 })).filter((p) => p.a !== 0);
  const backtestMapePct = pairs.length === 0
    ? null
    : (pairs.reduce((s, p) => s + Math.abs(p.a - p.f) / Math.abs(p.a), 0) / pairs.length) * 100;

  let stockOutAt: number | null = null;
  if (stock !== null && stock >= 0) {
    let running = 0;
    for (let i = 0; i < next.length; i++) {
      running += next[i] ?? 0;
      if (running >= stock) {
        stockOutAt = i + 1;
        break;
      }
    }
  }

  const reason = `पिछले ${h} आँकड़ों पर इस तरीके ने सबसे कम गलती की: ${METHOD_LABEL[best]}।`;
  return { method: best, reason, next, backtestMapePct, stockOutAt };
}
