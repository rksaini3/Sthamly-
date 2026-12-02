// Sthamly AI Worker: kisan data ka saaf roop. Agmarknet (data.gov.in) aur Open-Meteo ke jawab ko
// ek sahi, chhota shape mein badalta hai. Ye pure functions hain: network nahi, isliye test aasan.
// Jo field saaf na ho use chhod dete hain. Kuch bhi gadha nahi jaata.

export interface MandiRow {
  state: string;
  district: string;
  market: string;
  commodity: string;
  variety: string;
  arrivalDate: string;
  // ₹ prati quintal. Jo number na ho, wo null.
  minPrice: number | null;
  maxPrice: number | null;
  modalPrice: number | null;
}

export interface ForecastDay {
  date: string;
  tempMax: number | null;
  tempMin: number | null;
  rainMm: number | null;
  rainChancePct: number | null;
}

export interface GeoPlace {
  name: string;
  admin: string;
  latitude: number;
  longitude: number;
}

const TEXT_RE = /^[\p{L}\p{M}\p{N} .,'()\-]{1,60}$/u;

// Input saaf karna: trim, lambai aur akshar ki jaanch. Galat ho to null.
export function cleanText(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const t = value.trim().replace(/\s+/g, " ");
  return TEXT_RE.test(t) ? t : null;
}

export function cleanCoord(value: unknown, min: number, max: number): number | null {
  const n = typeof value === "string" && value.trim() !== "" ? Number(value) : value;
  if (typeof n !== "number" || !Number.isFinite(n) || n < min || n > max) return null;
  return Math.round(n * 10000) / 10000;
}

function num(value: unknown): number | null {
  if (typeof value === "number") return Number.isFinite(value) ? value : null;
  if (typeof value === "string" && value.trim() !== "") {
    const n = Number(value.replace(/,/g, ""));
    return Number.isFinite(n) ? n : null;
  }
  return null;
}

function str(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

// data.gov.in ka jawab: { records: [...] }. Har record ko MandiRow banate hain.
export function parseMandiRecords(json: unknown): MandiRow[] {
  if (typeof json !== "object" || json === null) return [];
  const records = (json as { records?: unknown }).records;
  if (!Array.isArray(records)) return [];
  const out: MandiRow[] = [];
  for (const raw of records) {
    if (typeof raw !== "object" || raw === null) continue;
    const r = raw as Record<string, unknown>;
    const commodity = str(r.commodity);
    const market = str(r.market);
    if (!commodity || !market) continue;
    out.push({
      state: str(r.state),
      district: str(r.district),
      market,
      commodity,
      variety: str(r.variety),
      arrivalDate: str(r.arrival_date),
      minPrice: num(r.min_price),
      maxPrice: num(r.max_price),
      modalPrice: num(r.modal_price),
    });
  }
  return out;
}

// Open-Meteo daily jawab: parallel arrays (time, temperature_2m_max, ...).
export function parseForecast(json: unknown): ForecastDay[] {
  if (typeof json !== "object" || json === null) return [];
  const daily = (json as { daily?: Record<string, unknown> }).daily;
  if (typeof daily !== "object" || daily === null) return [];
  const times = Array.isArray(daily.time) ? daily.time : [];
  const pick = (key: string): unknown[] => (Array.isArray(daily[key]) ? (daily[key] as unknown[]) : []);
  const tmax = pick("temperature_2m_max");
  const tmin = pick("temperature_2m_min");
  const rain = pick("precipitation_sum");
  const chance = pick("precipitation_probability_max");
  const out: ForecastDay[] = [];
  for (let i = 0; i < times.length; i++) {
    const date = str(times[i]);
    if (!date) continue;
    out.push({
      date,
      tempMax: num(tmax[i]),
      tempMin: num(tmin[i]),
      rainMm: num(rain[i]),
      rainChancePct: num(chance[i]),
    });
  }
  return out;
}

// Open-Meteo geocoding ka jawab: { results: [...] }. Khaali ho to [].
export function parseGeocode(json: unknown): GeoPlace[] {
  if (typeof json !== "object" || json === null) return [];
  const results = (json as { results?: unknown }).results;
  if (!Array.isArray(results)) return [];
  const out: GeoPlace[] = [];
  for (const raw of results) {
    if (typeof raw !== "object" || raw === null) continue;
    const r = raw as Record<string, unknown>;
    const lat = cleanCoord(r.latitude, -90, 90);
    const lon = cleanCoord(r.longitude, -180, 180);
    const name = str(r.name);
    if (lat === null || lon === null || !name) continue;
    const admin = [str(r.admin2), str(r.admin1)].filter(Boolean).join(", ");
    out.push({ name, admin, latitude: lat, longitude: lon });
  }
  return out;
}
