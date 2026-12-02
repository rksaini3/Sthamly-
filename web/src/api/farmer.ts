// Sthamly AI web: kisan ka live data (mandi bhaav aur mausam). Worker /api/farmer se.
// Bhaav aur mausam server ke jawab se hi aate hain; web kabhi kuch gadhta nahi.

import { requestJson } from "./client";

export interface MandiRow {
  state: string;
  district: string;
  market: string;
  commodity: string;
  variety: string;
  arrivalDate: string;
  minPrice: number | null;
  maxPrice: number | null;
  modalPrice: number | null;
}

export interface MandiResponse {
  ok: true;
  query: { commodity: string; state: string | null; district: string | null };
  rows: MandiRow[];
  source: string;
  fetched_at: string;
}

export interface ForecastDay {
  date: string;
  tempMax: number | null;
  tempMin: number | null;
  rainMm: number | null;
  rainChancePct: number | null;
}

export interface WeatherResponse {
  ok: true;
  place: string | null;
  latitude: number;
  longitude: number;
  days: ForecastDay[];
  source: string;
  fetched_at: string;
}

export function fetchMandi(
  token: string,
  q: { commodity: string; state?: string; district?: string },
): Promise<MandiResponse> {
  const params = new URLSearchParams({ commodity: q.commodity });
  if (q.state) params.set("state", q.state);
  if (q.district) params.set("district", q.district);
  return requestJson<MandiResponse>(`/api/farmer/mandi?${params.toString()}`, { token, method: "GET" });
}

export function fetchWeather(token: string, place: string): Promise<WeatherResponse> {
  const params = new URLSearchParams({ place });
  return requestJson<WeatherResponse>(`/api/farmer/weather?${params.toString()}`, { token, method: "GET" });
}
