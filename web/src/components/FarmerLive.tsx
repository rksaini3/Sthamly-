// Sthamly AI web: kisan ka live panel. Mandi bhaav (Agmarknet) aur 7 din ka mausam (Open-Meteo).
// Jawab sirf server se. Kuch na mile to saaf sandesh, koi andaza nahi.

import { useState, type FormEvent } from "react";
import { fetchMandi, fetchWeather, type ForecastDay, type MandiRow } from "../api/farmer";
import "./FarmerLive.css";

interface FarmerLiveProps {
  getToken: () => Promise<string | null>;
}

const WEEKDAYS = ["रवि", "सोम", "मंगल", "बुध", "गुरु", "शुक्र", "शनि"];

function rupees(n: number | null): string {
  return n === null ? "—" : `₹${Math.round(n).toLocaleString("en-IN")}`;
}

function dayLabel(iso: string): string {
  const d = new Date(`${iso}T00:00:00+05:30`);
  return Number.isNaN(d.getTime()) ? iso : `${WEEKDAYS[d.getDay()]} ${d.getDate()}`;
}

function errorText(err: unknown): string {
  return err instanceof Error && err.message ? err.message : "अभी जानकारी नहीं मिल पा रही। थोड़ी देर बाद फिर कोशिश करें।";
}

export function FarmerLive({ getToken }: FarmerLiveProps) {
  const [commodity, setCommodity] = useState("");
  const [state, setState] = useState("");
  const [district, setDistrict] = useState("");
  const [mandiRows, setMandiRows] = useState<MandiRow[] | null>(null);
  const [mandiMeta, setMandiMeta] = useState<string | null>(null);
  const [mandiBusy, setMandiBusy] = useState(false);
  const [mandiError, setMandiError] = useState<string | null>(null);

  const [place, setPlace] = useState("");
  const [days, setDays] = useState<ForecastDay[] | null>(null);
  const [placeName, setPlaceName] = useState<string | null>(null);
  const [wxBusy, setWxBusy] = useState(false);
  const [wxError, setWxError] = useState<string | null>(null);

  async function onMandi(e: FormEvent) {
    e.preventDefault();
    const c = commodity.trim();
    if (!c) return;
    setMandiBusy(true);
    setMandiError(null);
    try {
      const token = await getToken();
      if (!token) throw new Error("पहले लॉगिन करें।");
      const res = await fetchMandi(token, { commodity: c, state: state.trim() || undefined, district: district.trim() || undefined });
      setMandiRows(res.rows);
      setMandiMeta(`${res.source} · ${new Date(res.fetched_at).toLocaleString("hi-IN")}`);
    } catch (err) {
      setMandiRows(null);
      setMandiError(errorText(err));
    } finally {
      setMandiBusy(false);
    }
  }

  async function onWeather(e: FormEvent) {
    e.preventDefault();
    const p = place.trim();
    if (!p) return;
    setWxBusy(true);
    setWxError(null);
    try {
      const token = await getToken();
      if (!token) throw new Error("पहले लॉगिन करें।");
      const res = await fetchWeather(token, p);
      setDays(res.days);
      setPlaceName(res.place);
    } catch (err) {
      setDays(null);
      setWxError(errorText(err));
    } finally {
      setWxBusy(false);
    }
  }

  return (
    <div className="fl">
      <section className="fl-card" aria-label="मंडी भाव">
        <h3 className="fl-title">मंडी भाव</h3>
        <p className="fl-hint">फ़सल का अंग्रेज़ी नाम लिखें, जैसे Potato, Onion, Wheat।</p>
        <form className="fl-form" onSubmit={onMandi}>
          <input className="fl-input" placeholder="फ़सल (जैसे Potato)" value={commodity} onChange={(e) => setCommodity(e.target.value)} maxLength={60} />
          <input className="fl-input" placeholder="राज्य (वैकल्पिक)" value={state} onChange={(e) => setState(e.target.value)} maxLength={60} />
          <input className="fl-input" placeholder="ज़िला (वैकल्पिक)" value={district} onChange={(e) => setDistrict(e.target.value)} maxLength={60} />
          <button className="fl-btn" type="submit" disabled={mandiBusy || !commodity.trim()}>
            {mandiBusy ? "देख रहे हैं…" : "भाव देखें"}
          </button>
        </form>
        {mandiError && <p className="fl-error" role="alert">{mandiError}</p>}
        {mandiRows !== null && mandiRows.length === 0 && (
          <p className="fl-empty">इस फ़सल का आज का भाव नहीं मिला। राज्य या ज़िला बदलकर देखें।</p>
        )}
        {mandiRows !== null && mandiRows.length > 0 && (
          <>
            <div className="fl-table-wrap">
              <table className="fl-table">
                <thead>
                  <tr>
                    <th>मंडी</th>
                    <th>कम</th>
                    <th>भाव</th>
                    <th>ज़्यादा</th>
                  </tr>
                </thead>
                <tbody>
                  {mandiRows.map((r, i) => (
                    <tr key={`${r.market}-${r.variety}-${i}`}>
                      <td>
                        <span className="fl-market">{r.market}</span>
                        <span className="fl-sub">{[r.district, r.variety].filter(Boolean).join(" · ")}</span>
                      </td>
                      <td>{rupees(r.minPrice)}</td>
                      <td className="fl-modal">{rupees(r.modalPrice)}</td>
                      <td>{rupees(r.maxPrice)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="fl-meta">भाव ₹ प्रति क्विंटल · {mandiMeta}</p>
          </>
        )}
      </section>

      <section className="fl-card" aria-label="मौसम">
        <h3 className="fl-title">7 दिन का मौसम{placeName ? ` · ${placeName}` : ""}</h3>
        <form className="fl-form fl-form-row" onSubmit={onWeather}>
          <input className="fl-input" placeholder="गाँव या कस्बा (जैसे Lucknow)" value={place} onChange={(e) => setPlace(e.target.value)} maxLength={60} />
          <button className="fl-btn" type="submit" disabled={wxBusy || !place.trim()}>
            {wxBusy ? "देख रहे हैं…" : "मौसम देखें"}
          </button>
        </form>
        {wxError && <p className="fl-error" role="alert">{wxError}</p>}
        {days !== null && days.length > 0 && (
          <>
            <ul className="fl-days">
              {days.map((d) => (
                <li key={d.date} className="fl-day">
                  <span className="fl-day-name">{dayLabel(d.date)}</span>
                  <span className="fl-day-temp">{d.tempMax === null ? "—" : `${Math.round(d.tempMax)}°`} / {d.tempMin === null ? "—" : `${Math.round(d.tempMin)}°`}</span>
                  <span className="fl-day-rain">बारिश {d.rainMm ?? "—"} mm{d.rainChancePct !== null ? ` · ${d.rainChancePct}%` : ""}</span>
                </li>
              ))}
            </ul>
            <p className="fl-meta">स्रोत: Open-Meteo</p>
          </>
        )}
      </section>
    </div>
  );
}
