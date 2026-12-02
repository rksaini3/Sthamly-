// Sthamly AI Worker: Agmarknet (data.gov.in) aur Open-Meteo ko bulane wale functions.
// Har call par timeout hai, aur jawab KV (env.STATE) mein cache hota hai, taaki baar-baar upstream na jaaye.
// Agmarknet ke liye AGMARKNET_API_KEY (wrangler secret) chahiye: data.gov.in par free registration se milti hai.

import type { Env } from "../env";
import { parseForecast, parseGeocode, parseMandiRecords, type ForecastDay, type GeoPlace, type MandiRow } from "./normalize";

// Agmarknet: "Current Daily Price of Various Commodities from Various Markets (Mandi)" resource.
const MANDI_RESOURCE = "9ef84268-d588-465a-a308-a864a43d0070";
const MANDI_TTL_SECONDS = 6 * 60 * 60;
const WEATHER_TTL_SECONDS = 60 * 60;
const TIMEOUT_MS = 8000;

export class UpstreamError extends Error {
  constructor(readonly reason: "not_configured" | "unavailable") {
    super(reason);
  }
}

async function getJson(url: string): Promise<unknown> {
  let res: Response;
  try {
    res = await fetch(url, { signal: AbortSignal.timeout(TIMEOUT_MS), headers: { Accept: "application/json" } });
  } catch {
    throw new UpstreamError("unavailable");
  }
  if (!res.ok) throw new UpstreamError("unavailable");
  try {
    return await res.json();
  } catch {
    throw new UpstreamError("unavailable");
  }
}

async function cached<T>(env: Env, key: string, ttl: number, load: () => Promise<T>): Promise<T> {
  try {
    const hit = await env.STATE.get(key, "json");
    if (hit !== null) return hit as T;
  } catch {
    // Cache na pade to seedha upstream.
  }
  const fresh = await load();
  try {
    await env.STATE.put(key, JSON.stringify(fresh), { expirationTtl: ttl });
  } catch {
    // Cache na likhe to bhi jawab de do.
  }
  return fresh;
}

export interface MandiQuery {
  commodity: string;
  state: string | null;
  district: string | null;
}

export async function fetchMandi(env: Env, q: MandiQuery): Promise<MandiRow[]> {
  const key = env.AGMARKNET_API_KEY;
  if (!key) throw new UpstreamError("not_configured");
  const cacheKey = `farmer:mandi:${q.commodity}:${q.state ?? ""}:${q.district ?? ""}`.toLowerCase();
  return cached(env, cacheKey, MANDI_TTL_SECONDS, async () => {
    const params = new URLSearchParams({ "api-key": key, format: "json", limit: "100" });
    params.set("filters[commodity]", q.commodity);
    if (q.state) params.set("filters[state]", q.state);
    if (q.district) params.set("filters[district]", q.district);
    const json = await getJson(`https://api.data.gov.in/resource/${MANDI_RESOURCE}?${params.toString()}`);
    return parseMandiRecords(json);
  });
}

export async function fetchForecast(env: Env, lat: number, lon: number): Promise<ForecastDay[]> {
  const cacheKey = `farmer:wx:${lat.toFixed(2)}:${lon.toFixed(2)}`;
  return cached(env, cacheKey, WEATHER_TTL_SECONDS, async () => {
    const params = new URLSearchParams({
      latitude: String(lat),
      longitude: String(lon),
      daily: "temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max",
      timezone: "Asia/Kolkata",
      forecast_days: "7",
    });
    const json = await getJson(`https://api.open-meteo.com/v1/forecast?${params.toString()}`);
    return parseForecast(json);
  });
}

// Jagah ka naam se coordinates. Sirf Bharat mein dhoondhta hai.
export async function geocodeIndia(name: string): Promise<GeoPlace[]> {
  const params = new URLSearchParams({ name, count: "5", language: "hi", countryCode: "IN", format: "json" });
  const json = await getJson(`https://geocoding-api.open-meteo.com/v1/search?${params.toString()}`);
  return parseGeocode(json);
}
