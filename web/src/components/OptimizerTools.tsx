// Sthamly AI web: plugins ke optimizer tools (डिलीवरी रूट, बजट का चुनाव, काम का शेड्यूल). Logic lib/ mein hai; yahan sirf UI.
// Sab hisaab browser mein hota hai, server ko kuch nahi jaata.

import { useState } from "react";
import { MAX_STOPS, optimizeRoute, parseStops, type Metric } from "../lib/routeOptimizer";
import { MAX_BUDGET, parseKnapItems, solveKnapsack, type KnapItem } from "../lib/knapsack";
import { MAX_JOBS, parseJobs, solveSchedule } from "../lib/jobShop";

export function RouteTool() {
  const [text, setText] = useState("घर, 0, 0\nदुकान A, 4, 3\nदुकान B, 8, 1\nग्राहक C, 6, 7");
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

  return (
    <div className="pl-body">
      <p className="pl-note">
        हर लाइन में "नाम, x, y" लिखें (ज़्यादा से ज़्यादा {MAX_STOPS} स्टॉप)। पहला स्टॉप शुरुआत है और रास्ता वहीं लौटता है।
        दूरी सीधी हवाई रेखा की है, सड़क की नहीं। यह साधारण गणित है, क्वांटम नहीं।
      </p>
      <label className="pl-label">निर्देशांक का तरीका
        <select value={metric} onChange={(e) => setMetric(e.target.value as Metric)}>
          <option value="plane">x, y (सामान्य बिंदु)</option>
          <option value="geo">lat, lon (GPS, दूरी km में)</option>
        </select>
      </label>
      <p className="pl-note">
        {metric === "geo" ? "lat -90 से 90, lon -180 से 180। दूरी haversine से km में।" : "x और y कोई भी अंक हो सकते हैं।"}
      </p>
      <label className="pl-label">स्टॉप
        <textarea rows={5} value={text} onChange={(e) => setText(e.target.value)} />
      </label>
      <button type="button" className="pl-primary" onClick={run}>रूट निकालें</button>
      {errors.map((e) => <p key={e} className="pl-note">{e}</p>)}
      {result && (
        <div className="pl-result">
          <p>सबसे छोटा क्रम: {result.order.map((i) => stops[i]?.name ?? "").join(" → ")} → {stops[result.order[0] ?? 0]?.name ?? ""}</p>
          <p>कुल दूरी: {result.bestLength.toFixed(1)}{unit} (पहले वाले तरीके से {result.startLength.toFixed(1)}{unit}, {result.savingPct.toFixed(1)}% कम)</p>
        </div>
      )}
    </div>
  );
}

export function KnapsackTool() {
  const [text, setText] = useState("साबुन, 120, 30\nतेल, 200, 55\nचावल, 350, 80\nदाल, 180, 40");
  const [budget, setBudget] = useState("500");
  const [items, setItems] = useState<KnapItem[]>([]);
  const [result, setResult] = useState<ReturnType<typeof solveKnapsack>>(null);
  const [errors, setErrors] = useState<string[]>([]);

  function run() {
    const parsed = parseKnapItems(text);
    const b = Number(budget);
    const errs = [...parsed.errors];
    if (!Number.isInteger(b) || b < 0 || b > MAX_BUDGET) errs.push(`बजट 0 से ${MAX_BUDGET} के बीच पूरा अंक हो`);
    setErrors(errs);
    setItems(parsed.items);
    setResult(errs.length === 0 ? solveKnapsack(parsed.items, b) : null);
  }

  return (
    <div className="pl-body">
      <p className="pl-note">हर लाइन में "नाम, कीमत, फ़ायदा" लिखें (कीमत पूरा अंक)। बजट के अंदर सबसे ज़्यादा फ़ायदा चुना जाएगा। यह सटीक हिसाब है (DP)।</p>
      <label className="pl-label">आइटम
        <textarea rows={5} value={text} onChange={(e) => setText(e.target.value)} />
      </label>
      <label className="pl-label">बजट (₹)
        <input inputMode="numeric" value={budget} onChange={(e) => setBudget(e.target.value)} />
      </label>
      <button type="button" className="pl-primary" onClick={run}>सबसे अच्छा चुनाव</button>
      {errors.map((e) => <p key={e} className="pl-note">{e}</p>)}
      {result && (
        <div className="pl-result">
          <p>चुने गए: {result.chosen.length === 0 ? "कोई नहीं" : result.chosen.map((i) => items[i]?.name ?? "").join(", ")}</p>
          <p>कुल कीमत: ₹{result.cost} | कुल फ़ायदा: {result.value}</p>
        </div>
      )}
    </div>
  );
}

export function ScheduleTool() {
  const [text, setText] = useState("2:5, 1:3\n1:2, 2:4");
  const [result, setResult] = useState<ReturnType<typeof solveSchedule>>(null);
  const [errors, setErrors] = useState<string[]>([]);

  function run() {
    const parsed = parseJobs(text);
    setErrors(parsed.errors);
    setResult(parsed.errors.length === 0 ? solveSchedule(parsed.jobs) : null);
  }

  return (
    <div className="pl-body">
      <p className="pl-note">हर लाइन एक काम है। उसके चरण "मशीन:समय" में, कॉमा से अलग (जैसे 2:5, 1:3 = पहले मशीन 2 पर 5 मिनट, फिर मशीन 1 पर 3 मिनट)। ज़्यादा से ज़्यादा {MAX_JOBS} काम।</p>
      <label className="pl-label">काम
        <textarea rows={5} value={text} onChange={(e) => setText(e.target.value)} />
      </label>
      <button type="button" className="pl-primary" onClick={run}>शेड्यूल बनाएँ</button>
      {errors.map((e) => <p key={e} className="pl-note">{e}</p>)}
      {result && (
        <div className="pl-result">
          <p>कुल समय (सबसे छोटा): {result.makespan}</p>
          <p>पहले वाले तरीके से: {result.greedyMakespan}{result.greedyMakespan > 0 ? ` (${(((result.greedyMakespan - result.makespan) / result.greedyMakespan) * 100).toFixed(1)}% कम)` : ""}</p>
        </div>
      )}
    </div>
  );
}
