// Sthamly web: anumaan ke saved runs (worker: /api/forecast/runs). Login zaroori.
import { requestJson } from "./client";

export type ForecastMethodName = "naive" | "avg" | "trend";

export interface ForecastRunView {
  id: string;
  label: string;
  method: string;
  predicted: number[];
  actual: number[] | null;
  created_at: string;
  mape_pct: number | null;
}

export interface ForecastRunList {
  runs: ForecastRunView[];
  average_mape_pct: number | null;
}

export function listForecastRuns(token: string): Promise<ForecastRunList> {
  return requestJson<ForecastRunList>("/api/forecast/runs", { token, method: "GET" });
}

export function createForecastRun(
  token: string,
  body: { label: string; method: ForecastMethodName; predicted: number[] },
): Promise<ForecastRunView> {
  return requestJson<ForecastRunView>("/api/forecast/runs", { token, method: "POST", body });
}

export function setForecastActual(token: string, id: string, actual: number[]): Promise<ForecastRunView> {
  return requestJson<ForecastRunView>(`/api/forecast/runs/${encodeURIComponent(id)}`, {
    token,
    method: "PATCH",
    body: { actual },
  });
}
