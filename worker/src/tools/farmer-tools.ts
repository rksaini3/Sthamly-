// Sthamly AI worker: kisan ke tools (sirf padhne wale). Asli kaam farmer/upstream.ts karta hai.
// Har tool ka naam registry (supabase tool_registry) mein hona zaroori hai, tabhi chalta hai.

import type { Env } from "../env";
import { cleanCoord, cleanText } from "../farmer/normalize";
import { fetchForecast, fetchMandi, geocodeIndia, UpstreamError } from "../farmer/upstream";
import type { ToolHandler } from "./gateway";

// Upstream ki galti ko saaf naam ke error mein badalo, taaki gateway audit mein sahi outcome likhe.
async function guard<T>(p: () => Promise<T>): Promise<T> {
  try {
    return await p();
  } catch (err) {
    if (err instanceof UpstreamError) {
      const e = new Error(err.reason === "not_configured" ? "NotConfigured" : "UpstreamUnavailable");
      e.name = err.reason === "not_configured" ? "NotConfigured" : "UpstreamUnavailable";
      throw e;
    }
    throw err;
  }
}

export const mandiPricesHandler: ToolHandler = async (args, env: Env) => {
  const commodity = cleanText(args.commodity);
  if (!commodity) throw invalid("फ़सल का नाम अंग्रेज़ी में दें, जैसे Potato या Onion।");
  const state = args.state === undefined || args.state === null ? null : cleanText(args.state);
  const district = args.district === undefined || args.district === null ? null : cleanText(args.district);
  const rows = await guard(() => fetchMandi(env, { commodity, state, district }));
  return { query: { commodity, state, district }, rows, source: "Agmarknet (data.gov.in)", fetched_at: new Date().toISOString() };
};

export const weatherForecastHandler: ToolHandler = async (args, env: Env) => {
  let lat = cleanCoord(args.lat, -90, 90);
  let lon = cleanCoord(args.lon, -180, 180);
  let placeName: string | null = null;
  if (lat === null || lon === null) {
    const place = cleanText(args.place);
    if (!place) throw invalid("जगह का नाम या सही coordinates दें।");
    const found = await guard(() => geocodeIndia(place));
    const first = found[0];
    if (!first) throw invalid("यह जगह नहीं मिली। ज़िले या कस्बे का नाम लिखें।");
    lat = first.latitude;
    lon = first.longitude;
    placeName = first.admin ? `${first.name}, ${first.admin}` : first.name;
  }
  const days = await guard(() => fetchForecast(env, lat as number, lon as number));
  return { place: placeName, latitude: lat, longitude: lon, days, source: "Open-Meteo", fetched_at: new Date().toISOString() };
};

function invalid(message: string): Error {
  const e = new Error(message);
  e.name = "InvalidArgs";
  return e;
}

export const FARM_HANDLERS: Record<string, ToolHandler> = {
  farm_mandi_prices: mandiPricesHandler,
  farm_weather_forecast: weatherForecastHandler,
};
