// Sthamly Worker: anumaan ke saved runs ka pure hisaab aur input check (DB ke bina, test ke liye).

export const FORECAST_METHODS = ["naive", "avg", "trend"] as const;
export type ForecastMethod = (typeof FORECAST_METHODS)[number];
export const MAX_RUN_PERIODS = 12;
const MAX_ABS = 1e12;

export type ParseResult<T> = { ok: true; value: T } | { ok: false; message: string };

function numbersOk(arr: unknown, max: number): arr is number[] {
  return (
    Array.isArray(arr) &&
    arr.length >= 1 &&
    arr.length <= max &&
    arr.every((v) => typeof v === "number" && Number.isFinite(v) && Math.abs(v) <= MAX_ABS)
  );
}

export function parseCreateRun(v: unknown): ParseResult<{ label: string; method: ForecastMethod; predicted: number[] }> {
  if (typeof v !== "object" || v === null) return { ok: false, message: "JSON object bhejein." };
  const o = v as { label?: unknown; method?: unknown; predicted?: unknown };
  const label = typeof o.label === "string" && o.label.trim().length > 0 ? o.label.trim().slice(0, 60) : "अनुमान";
  if (typeof o.method !== "string" || !(FORECAST_METHODS as readonly string[]).includes(o.method)) {
    return { ok: false, message: "method naam sahi nahi." };
  }
  if (!numbersOk(o.predicted, MAX_RUN_PERIODS)) {
    return { ok: false, message: `predicted 1 se ${MAX_RUN_PERIODS} sahi numbers ki list ho.` };
  }
  return { ok: true, value: { label, method: o.method as ForecastMethod, predicted: o.predicted } };
}

// Asli aankde: utni hi ginti mein hon jitne anumaan the.
export function parseActual(v: unknown, expectedLen: number): ParseResult<number[]> {
  if (typeof v !== "object" || v === null) return { ok: false, message: "JSON object bhejein." };
  const actual = (v as { actual?: unknown }).actual;
  if (!numbersOk(actual, MAX_RUN_PERIODS) || actual.length !== expectedLen) {
    return { ok: false, message: `actual mein utne hi numbers hon jitne anumaan the (${expectedLen}).` };
  }
  return { ok: true, value: actual };
}

// Ausat galti (%): sirf jahan asli aankda zero na ho. Koi aisa aankda na ho to null.
export function mapePct(predicted: number[], actual: number[]): number | null {
  const pairs = actual
    .map((a, i) => ({ a, f: predicted[i] ?? 0 }))
    .filter((p) => p.a !== 0);
  if (pairs.length === 0) return null;
  const sum = pairs.reduce((s, p) => s + Math.abs(p.a - p.f) / Math.abs(p.a), 0);
  return (sum / pairs.length) * 100;
}

// Kai runs ki ausat galti. Jin runs mein galti nahi nikli, unhe chhodkar.
export function averageMape(values: Array<number | null>): number | null {
  const got = values.filter((v): v is number => v !== null);
  if (got.length === 0) return null;
  return got.reduce((s, v) => s + v, 0) / got.length;
}
