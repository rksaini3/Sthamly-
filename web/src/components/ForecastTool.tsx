// Sthamly AI web: "अनुमान" plugin. Koi bhi aankde (bikri, stock, kuch bhi) daalo, agle kuch periods ka anumaan.
// Sab hisaab browser mein. Ye bahar ki ghatnaon (tyohar, sale, mausam) ko nahi gintaa, sirf aankdon ka rujhan dekhta hai.

import { useState } from "react";
import { createForecastRun } from "../api/forecastRuns";
import { useAuth } from "../auth/AuthProvider";
import { forecast, MAX_HORIZON, METHOD_LABEL, parseSeries, type ForecastResult } from "../lib/forecast";
import { ForecastRuns } from "./ForecastRuns";

const EXAMPLE = "10\n12\n11\n14\n13\n16\n15\n18";
const EXAMPLE_HORIZON = "3";

function ToolSteps({ steps }: { steps: string[] }) {
  return (
    <ol className="pl-steps">
      {steps.map((s) => <li key={s}>{s}</li>)}
    </ol>
  );
}

export function ForecastTool() {
  const [text, setText] = useState(EXAMPLE);
  const [horizon, setHorizon] = useState(EXAMPLE_HORIZON);
  const [stock, setStock] = useState("");
  const [result, setResult] = useState<ForecastResult | null>(null);
  const [errors, setErrors] = useState<string[]>([]);
  const [saveMsg, setSaveMsg] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);
  const { status, getAccessToken } = useAuth();

  async function saveRun() {
    if (!result) return;
    const token = await getAccessToken();
    if (!token) return;
    try {
      await createForecastRun(token, {
        label: new Date().toLocaleString("hi-IN"),
        method: result.method,
        predicted: result.next,
      });
      setSaveMsg("अनुमान सहेज लिया गया।");
      setRefreshKey((k) => k + 1);
    } catch {
      setSaveMsg("अनुमान सहेजा नहीं जा सका। फिर कोशिश करें।");
    }
  }

  function run() {
    const parsed = parseSeries(text);
    const errs = [...parsed.errors];
    const h = Number(horizon);
    if (!Number.isInteger(h) || h < 1 || h > MAX_HORIZON) {
      errs.push(`आगे कितने period देखने हैं: 1 से ${MAX_HORIZON} के बीच पूरी संख्या।`);
    }
    let stockVal: number | null = null;
    if (stock.trim() !== "") {
      const s = Number(stock);
      if (!Number.isFinite(s) || s < 0) errs.push("स्टॉक 0 या उससे ज़्यादा की संख्या हो।");
      else stockVal = s;
    }
    if (parsed.values.length > 0 && parsed.values.length < 4) {
      errs.push("कम से कम 4 आँकड़े दें, तभी रुझान पहचाना जा सकता है।");
    }
    setErrors(errs);
    if (errs.length > 0) {
      setResult(null);
      return;
    }
    setResult(forecast(parsed.values, h, stockVal));
  }

  function fillExample() {
    setText(EXAMPLE);
    setHorizon(EXAMPLE_HORIZON);
    setStock("");
    setErrors([]);
    setResult(null);
  }

  return (
    <div className="pl-body">
      <ToolSteps
        steps={[
          "हर लाइन में एक आँकड़ा लिखें, जैसे रोज़ की बिक्री, सबसे पुराना पहले।",
          "कितने आगे के period चाहिए, वो लिखें। चाहें तो मौजूदा स्टॉक भी लिखें।",
          "\"अनुमान निकालें\" दबाएँ।",
        ]}
      />
      <p className="pl-note">
        यह सिर्फ़ आपके दिए आँकड़ों का रुझान देखता है। त्योहार, सेल या मौसम जैसी बातें इसमें नहीं गिनी जातीं।
      </p>
      <label className="pl-label">आँकड़े (हर लाइन में एक)
        <textarea rows={6} value={text} onChange={(e) => setText(e.target.value)} />
      </label>
      <div className="pl-row">
        <label className="pl-label">आगे कितने period
          <input inputMode="numeric" value={horizon} onChange={(e) => setHorizon(e.target.value)} />
        </label>
        <label className="pl-label">मौजूदा स्टॉक (वैकल्पिक)
          <input inputMode="decimal" value={stock} onChange={(e) => setStock(e.target.value)} />
        </label>
      </div>
      <div className="pl-actions">
        <button type="button" className="pl-primary" onClick={run}>अनुमान निकालें</button>
        <button type="button" className="pl-link-btn" onClick={fillExample}>उदाहरण भरें</button>
      </div>
      {errors.map((e) => <p key={e} className="pl-error">{e}</p>)}
      {result && (
        <div className="pl-result">
          <p><strong>अगले {result.next.length} period का अनुमान:</strong> {result.next.map((v) => v.toFixed(1)).join(", ")}</p>
          <p className="pl-note">{result.reason}</p>
          <p className="pl-note">
            {result.backtestMapePct === null
              ? "पिछले आँकड़े सब शून्य थे, इसलिए गलती का % नहीं निकला।"
              : `पिछले आँकड़ों पर अनुमान की औसत गलती लगभग ${result.backtestMapePct.toFixed(1)}% रही। ये संख्या आपको भरोसे का अंदाज़ा देती है।`}
          </p>
          {stock.trim() !== "" && (
            <p>
              <strong>स्टॉक:</strong>{" "}
              {result.stockOutAt === null
                ? `अगले ${result.next.length} period में स्टॉक खत्म होने का अंदेशा नहीं।`
                : `लगभग ${result.stockOutAt} period में स्टॉक खत्म हो सकता है।`}
            </p>
          )}
          <p className="pl-note">तरीका: {METHOD_LABEL[result.method]}</p>
          {status === "signed_in" && (
            <button type="button" className="pl-link-btn" onClick={saveRun}>यह अनुमान सहेजें</button>
          )}
          {saveMsg && <p className="pl-note">{saveMsg}</p>}
        </div>
      )}
      <ForecastRuns refreshKey={refreshKey} />
    </div>
  );
}
