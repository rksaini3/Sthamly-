// Sthamly AI web: saved anumaan aur asli aankde bharne ka hissa. Accuracy yahin se dikhti hai.
import { useCallback, useEffect, useState } from "react";
import { listForecastRuns, setForecastActual, type ForecastRunList } from "../api/forecastRuns";
import { useAuth } from "../auth/AuthProvider";

// Asli aankde: har line ya comma se ek number.
function parseNumbers(raw: string): number[] | null {
  const parts = raw.split(/[\n,]+/).map((p) => p.trim()).filter((p) => p !== "");
  const nums = parts.map(Number);
  if (nums.some((n) => !Number.isFinite(n) || n < 0)) return null;
  return nums;
}

export function ForecastRuns({ refreshKey }: { refreshKey: number }) {
  const { status, getAccessToken } = useAuth();
  const [data, setData] = useState<ForecastRunList | null>(null);
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [msg, setMsg] = useState("");

  const load = useCallback(async () => {
    const token = await getAccessToken();
    if (!token) return;
    try {
      setData(await listForecastRuns(token));
      setMsg("");
    } catch {
      setMsg("सहेजे गए अनुमान अभी नहीं आ रहे। थोड़ी देर बाद फिर कोशिश करें।");
    }
  }, [getAccessToken]);

  useEffect(() => {
    if (status === "signed_in") void load();
  }, [status, load, refreshKey]);

  if (status !== "signed_in") {
    return <p className="pl-note">सहेजे गए अनुमान और सटीकता देखने के लिए लॉग इन करें।</p>;
  }

  async function saveActual(runId: string, expectedLen: number) {
    const nums = parseNumbers(drafts[runId] ?? "");
    if (!nums || nums.length !== expectedLen) {
      setErrors({ ...errors, [runId]: `ठीक ${expectedLen} आँकड़े दें, हर लाइन में एक।` });
      return;
    }
    const token = await getAccessToken();
    if (!token) return;
    try {
      await setForecastActual(token, runId, nums);
      setErrors({ ...errors, [runId]: "" });
      setDrafts({ ...drafts, [runId]: "" });
      await load();
    } catch {
      setErrors({ ...errors, [runId]: "आँकड़े सहेजे नहीं जा सके। फिर कोशिश करें।" });
    }
  }

  return (
    <div className="pl-result">
      <h3>सहेजे गए अनुमान</h3>
      {msg && <p className="pl-error">{msg}</p>}
      {data && data.average_mape_pct !== null && (
        <p><strong>अब तक की औसत गलती:</strong> लगभग {data.average_mape_pct.toFixed(1)}%</p>
      )}
      {data && data.runs.length === 0 && <p className="pl-note">अभी कोई अनुमान सहेजा नहीं गया।</p>}
      {data?.runs.map((r) => (
        <div key={r.id} className="pl-note">
          <p>
            <strong>{r.label}</strong> · {new Date(r.created_at).toLocaleDateString("hi-IN")} · तरीका: {r.method}
          </p>
          <p>अनुमान: {r.predicted.map((v) => v.toFixed(1)).join(", ")}</p>
          {r.actual ? (
            <p>
              असली: {r.actual.join(", ")} · गलती: {r.mape_pct === null ? "—" : `${r.mape_pct.toFixed(1)}%`}
            </p>
          ) : (
            <>
              <textarea
                rows={3}
                placeholder={`असली ${r.predicted.length} आँकड़े, हर लाइन में एक`}
                value={drafts[r.id] ?? ""}
                onChange={(e) => setDrafts({ ...drafts, [r.id]: e.target.value })}
              />
              <button type="button" className="pl-link-btn" onClick={() => saveActual(r.id, r.predicted.length)}>
                असली आँकड़े सहेजें
              </button>
              {errors[r.id] && <p className="pl-error">{errors[r.id]}</p>}
            </>
          )}
        </div>
      ))}
    </div>
  );
}
