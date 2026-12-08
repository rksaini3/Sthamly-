// Sthamly AI web: plugins ke optimizer tools (रूट प्लानर, बजट प्लानर, काम का शेड्यूल). Logic lib/ mein hai; yahan sirf UI.
// Sab hisaab browser mein hota hai, server ko kuch nahi jaata.

import { useState } from "react";
import { MAX_STOPS, optimizeRoute, parseStops, type Metric } from "../lib/routeOptimizer";
import { MAX_BUDGET, parseKnapItems, solveKnapsack, type KnapItem } from "../lib/knapsack";
import { MAX_JOBS, parseJobs, solveSchedule } from "../lib/jobShop";

const ROUTE_EXAMPLE = "घर, 0, 0\nदुकान A, 4, 3\nदुकान B, 8, 1\nग्राहक C, 6, 7";
const KNAP_EXAMPLE = "साबुन, 120, 30\nतेल, 200, 55\nचावल, 350, 80\nदाल, 180, 40";
const KNAP_BUDGET_EXAMPLE = "500";
const SCHEDULE_EXAMPLE = "2:5, 1:3\n1:2, 2:4";

// Har tool ke upar chhote steps: user ko pata ho ki pehle kya bharna hai.
function ToolSteps({ steps }: { steps: string[] }) {
  return (
    <ol className="pl-steps">
      {steps.map((s) => <li key={s}>{s}</li>)}
    </ol>
  );
}

export function RouteTool() {
  const [text, setText] = useState(ROUTE_EXAMPLE);
  const [metric, setMetric] = useState<Metric>("plane");
  const [result, setResult] = useState<ReturnType<typeof optimizeRoute> | null>(null);
  const [stops, setStops] = useState<ReturnType<typeof parseStops>["stops"]>([]);
  const [errors, setErrors] = useState<string[]>([]);
  const unit = metric === "geo" ? " km" : "";

  function run() {
    const parsed = parseStops(text, metric);
    setErrors(parsed.errors);
    setStops(parsed.stops);
    if (parsed.errors.length > 0) { setResult(null); return; }
    setResult(optimizeRoute(parsed.stops, metric));
  }

  function fillExample() {
    setText(ROUTE_EXAMPLE);
    setMetric("plane");
    setErrors([]);
    setResult(null);
  }

  return (
    <div className="pl-body">
      <ToolSteps
        steps={[
          "पहली लाइन पर अपनी शुरुआत का स्थान लिखें।",
          "हर अगली लाइन पर एक स्टॉप लिखें: नाम, फिर उसका स्थान।",
          `"रूट निकालें" दबाएँ। ज़्यादा से ज़्यादा ${MAX_STOPS} स्टॉप।`,
        ]}
      />
      <p className="pl-note">
        स्थान दो तरह से लिख सकते हैं: नक़्शे पर x और y, या GPS का अक्षांश और देशांतर। दूरी सीधी हवाई रेखा की होती है, सड़क की नहीं।
      </p>
      <label className="pl-label">स्थान का तरीका
        <select value={metric} onChange={(e) => setMetric(e.target.value as Metric)}>
          <option value="plane">नक़्शे पर x, y</option>
          <option value="geo">GPS: अक्षांश, देशांतर (दूरी km में)</option>
        </select>
      </label>
      <p className="pl-note">
        {metric === "geo" ? "अक्षांश -90 से 90, देशांतर -180 से 180 के बीच रखें।" : "x और y कोई भी संख्या हो सकती है।"}
      </p>
      <label className="pl-label">स्टॉप की सूची
        <textarea rows={5} value={text} onChange={(e) => setText(e.target.value)} />
      </label>
      <div className="pl-actions">
        <button type="button" className="pl-primary" onClick={run}>रूट निकालें</button>
        <button type="button" className="pl-link-btn" onClick={fillExample}>उदाहरण भरें</button>
      </div>
      {errors.map((e) => <p key={e} className="pl-error">{e}</p>)}
      {result && (
        <div className="pl-result">
          <p><strong>सबसे छोटा रास्ता:</strong> {result.order.map((i) => stops[i]?.name ?? "").join(" → ")} → {stops[result.order[0] ?? 0]?.name ?? ""}</p>
          <p><strong>कुल दूरी:</strong> {result.bestLength.toFixed(1)}{unit}</p>
          <p className="pl-note">पहले वाले क्रम से {result.startLength.toFixed(1)}{unit} थी, यानी {result.savingPct.toFixed(1)}% कम।</p>
        </div>
      )}
    </div>
  );
}

export function KnapsackTool() {
  const [text, setText] = useState(KNAP_EXAMPLE);
  const [budget, setBudget] = useState(KNAP_BUDGET_EXAMPLE);
  const [items, setItems] = useState<KnapItem[]>([]);
  const [result, setResult] = useState<ReturnType<typeof solveKnapsack>>(null);
  const [errors, setErrors] = useState<string[]>([]);

  function run() {
    const parsed = parseKnapItems(text);
    const b = Number(budget);
    const errs = [...parsed.errors];
    if (!Number.isInteger(b) || b < 0 || b > MAX_BUDGET) errs.push(`बजट 0 से ${MAX_BUDGET} रुपये के बीच पूरी संख्या हो।`);
    setErrors(errs);
    setItems(parsed.items);
    setResult(errs.length === 0 ? solveKnapsack(parsed.items, b) : null);
  }

  function fillExample() {
    setText(KNAP_EXAMPLE);
    setBudget(KNAP_BUDGET_EXAMPLE);
    setErrors([]);
    setResult(null);
  }

  return (
    <div className="pl-body">
      <ToolSteps
        steps={[
          "अपना कुल बजट (₹) लिखें।",
          "हर सामान एक लाइन में लिखें: नाम, खरीदने का खर्च, और बेचने पर मिलने वाला फ़ायदा।",
          "\"सबसे अच्छा चुनाव\" दबाएँ। आपको बताया जाएगा कि इस बजट में कौन-सा सामान लेना सबसे फ़ायदेमंद है।",
        ]}
      />
      <label className="pl-label">आपका बजट (₹)
        <input inputMode="numeric" value={budget} onChange={(e) => setBudget(e.target.value)} />
      </label>
      <label className="pl-label">सामान की सूची (नाम, खर्च, फ़ायदा)
        <textarea rows={5} value={text} onChange={(e) => setText(e.target.value)} />
      </label>
      <div className="pl-actions">
        <button type="button" className="pl-primary" onClick={run}>सबसे अच्छा चुनाव</button>
        <button type="button" className="pl-link-btn" onClick={fillExample}>उदाहरण भरें</button>
      </div>
      {errors.map((e) => <p key={e} className="pl-error">{e}</p>)}
      {result && (
        <div className="pl-result">
          {result.chosen.length === 0 ? (
            <p>इस बजट में कोई भी सामान नहीं आ सकता। बजट बढ़ाएँ या सामान की कीमत कम करें।</p>
          ) : (
            <>
              <p><strong>इस बजट में ये सामान लें:</strong></p>
              <ul>
                {result.chosen.map((i) => <li key={i}>{items[i]?.name ?? ""}</li>)}
              </ul>
            </>
          )}
          <p><strong>कुल खर्च:</strong> ₹{result.cost} · <strong>कुल फ़ायदा:</strong> ₹{result.value}</p>
          <p className="pl-note">यह बजट के अंदर सबसे ज़्यादा फ़ायदा देने वाला चुनाव है।</p>
        </div>
      )}
    </div>
  );
}

export function ScheduleTool() {
  const [text, setText] = useState(SCHEDULE_EXAMPLE);
  const [result, setResult] = useState<ReturnType<typeof solveSchedule>>(null);
  const [errors, setErrors] = useState<string[]>([]);

  function run() {
    const parsed = parseJobs(text);
    setErrors(parsed.errors);
    setResult(parsed.errors.length === 0 ? solveSchedule(parsed.jobs) : null);
  }

  function fillExample() {
    setText(SCHEDULE_EXAMPLE);
    setErrors([]);
    setResult(null);
  }

  return (
    <div className="pl-body">
      <ToolSteps
        steps={[
          "हर लाइन में एक काम लिखें।",
          "काम के हर चरण को \"मशीन नंबर:समय\" में लिखें, कॉमा से अलग करके। उदाहरण: 2:5, 1:3 का मतलब है पहले मशीन 2 पर 5 मिनट, फिर मशीन 1 पर 3 मिनट।",
          `"शेड्यूल बनाएँ" दबाएँ। ज़्यादा से ज़्यादा ${MAX_JOBS} काम।`,
        ]}
      />
      <label className="pl-label">काम की सूची
        <textarea rows={5} value={text} onChange={(e) => setText(e.target.value)} />
      </label>
      <div className="pl-actions">
        <button type="button" className="pl-primary" onClick={run}>शेड्यूल बनाएँ</button>
        <button type="button" className="pl-link-btn" onClick={fillExample}>उदाहरण भरें</button>
      </div>
      {errors.map((e) => <p key={e} className="pl-error">{e}</p>)}
      {result && (
        <div className="pl-result">
          <p><strong>सबसे छोटा कुल समय:</strong> {result.makespan} मिनट</p>
          <p><strong>पहले वाले तरीके से:</strong> {result.greedyMakespan} मिनट{result.greedyMakespan > 0 ? ` (${(((result.greedyMakespan - result.makespan) / result.greedyMakespan) * 100).toFixed(1)}% कम)` : ""}</p>
        </div>
      )}
    </div>
  );
}
