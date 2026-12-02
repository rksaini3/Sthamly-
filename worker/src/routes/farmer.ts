// Sthamly AI Worker: /api/farmer (sirf login user)
//   GET /api/farmer/mandi?commodity=Potato&state=Uttar Pradesh&district=Agra   Agmarknet ke taaze mandi bhaav
//   GET /api/farmer/weather?place=Lucknow   ya  ?lat=26.85&lon=80.95            7 din ka mausam (Open-Meteo)
// Upstream ka data hi jaata hai. Kuch na mile to khaali list, bhaav gadha nahi jaata.

import { authenticate } from "../auth";
import { loadConfig, type Env } from "../env";
import { ApiError, toErrorResponse } from "../errors";
import { cleanCoord, cleanText } from "../farmer/normalize";
import { fetchForecast, fetchMandi, geocodeIndia, UpstreamError } from "../farmer/upstream";

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" },
  });
}

function upstreamError(err: unknown): never {
  if (err instanceof UpstreamError) {
    if (err.reason === "not_configured") {
      throw new ApiError("provider_unavailable", "मंडी भाव अभी उपलब्ध नहीं है। बाद में फिर कोशिश करें।");
    }
    throw new ApiError("provider_unavailable", "मौसम या मंडी की जानकारी अभी नहीं मिल पा रही। थोड़ी देर बाद कोशिश करें।");
  }
  throw err;
}

export async function handleFarmer(request: Request, env: Env): Promise<Response> {
  try {
    if (request.method !== "GET") throw new ApiError("invalid_request", "सिर्फ़ GET चलता है।");
    loadConfig(env);
    await authenticate(request, env);
    const url = new URL(request.url);
    const path = url.pathname;

    if (path === "/api/farmer/mandi") {
      const commodity = cleanText(url.searchParams.get("commodity"));
      if (!commodity) throw new ApiError("invalid_request", "फ़सल का नाम अंग्रेज़ी में लिखें, जैसे Potato या Onion।");
      const rawState = url.searchParams.get("state");
      const rawDistrict = url.searchParams.get("district");
      const state = rawState ? cleanText(rawState) : null;
      const district = rawDistrict ? cleanText(rawDistrict) : null;
      if ((rawState && !state) || (rawDistrict && !district)) {
        throw new ApiError("invalid_request", "राज्य या ज़िले का नाम सही नहीं है।");
      }
      let rows;
      try {
        rows = await fetchMandi(env, { commodity, state, district });
      } catch (err) {
        upstreamError(err);
      }
      return json({
        ok: true,
        query: { commodity, state, district },
        rows,
        source: "Agmarknet (data.gov.in)",
        fetched_at: new Date().toISOString(),
      });
    }

    if (path === "/api/farmer/weather") {
      let lat = cleanCoord(url.searchParams.get("lat"), -90, 90);
      let lon = cleanCoord(url.searchParams.get("lon"), -180, 180);
      let placeName: string | null = null;
      if (lat === null || lon === null) {
        const place = cleanText(url.searchParams.get("place"));
        if (!place) throw new ApiError("invalid_request", "जगह का नाम या सही coordinates दें।");
        let found;
        try {
          found = await geocodeIndia(place);
        } catch (err) {
          upstreamError(err instanceof UpstreamError ? err : new UpstreamError("unavailable"));
        }
        const first = found?.[0];
        if (!first) throw new ApiError("invalid_request", "यह जगह नहीं मिली। ज़िले या कस्बे का नाम लिखें।");
        lat = first.latitude;
        lon = first.longitude;
        placeName = first.admin ? `${first.name}, ${first.admin}` : first.name;
      }
      let days;
      try {
        days = await fetchForecast(env, lat, lon);
      } catch (err) {
        upstreamError(err);
      }
      return json({
        ok: true,
        place: placeName,
        latitude: lat,
        longitude: lon,
        days,
        source: "Open-Meteo",
        fetched_at: new Date().toISOString(),
      });
    }

    throw new ApiError("invalid_request", "यह रास्ता नहीं मिला।");
  } catch (err) {
    return toErrorResponse(err);
  }
}
