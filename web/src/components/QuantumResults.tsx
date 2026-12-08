// Sthamly AI web: क्वांटम लैब के हमारे अपने टेस्ट के नतीजे. Ye static table hai, koi AI ise nahi banata.
// Har nateeja usi test se hai jiska code repo ke bahar hai. Bade scale ya asli quantum hardware par nateeja alag ho sakta hai.

import "./QuantumResults.css";

interface Row {
  problem: string;
  setup: string;
  result: string;
}

const ROWS: Row[] = [
  {
    problem: "रूटिंग (TSP, QUBO रूप)",
    setup: "छोटे रूट, सही जवाब के मुकाबले",
    result: "SQA का औसत अंतर लगभग 12%, SA का लगभग 0.17%। सरल 2-opt भी SQA से आगे।",
  },
  {
    problem: "बजट में चुनाव (knapsack, n=200)",
    setup: "15 instance, बराबर गणना-बजट, CP-SAT सन्दर्भ",
    result: "CP-SAT सबसे अच्छा। ट्यून किए SQA का अंतर लगभग 0.65%, SA का लगभग 1.9%। दोबारा जाँच में भी यही क्रम।",
  },
  {
    problem: "काम बाँटना (partition, n=20)",
    setup: "40 instance, सही जवाब DP से",
    result: "SA हर बार सही। SQA 97.5% बार सही। सरल LPT सिर्फ 20% बार सही।",
  },
  {
    problem: "मशीन शेड्यूल (job-shop, 10 काम x 5 मशीन)",
    setup: "15 instance, CP-SAT 30 सेकंड",
    result: "CP-SAT हर केस में OPTIMAL। SA का औसत अतिरिक्त समय लगभग 0.3%। Greedy लगभग 34% ज़्यादा।",
  },
];

export function QuantumResults() {
  return (
    <details className="qr-box" open={false}>
      <summary>हमारे टेस्ट के नतीजे: क्लासिकल बनाम क्वांटम-इंस्पायर्ड</summary>
      <p className="qr-note">
        अभी तक क्वांटम-इंस्पायर्ड तरीका (SQA) किसी भी टेस्ट में CP-SAT जैसे क्लासिकल solver से बेहतर साबित नहीं हुआ। नतीजे हमारे अपने छोटे-मध्यम आकार के टेस्ट से हैं।
      </p>
      <div className="qr-table" role="table" aria-label="क्वांटम लैब के नतीजे">
        {ROWS.map((r) => (
          <div key={r.problem} className="qr-row" role="row">
            <div className="qr-cell qr-problem" role="cell">
              <strong>{r.problem}</strong>
              <span>{r.setup}</span>
            </div>
            <div className="qr-cell" role="cell">{r.result}</div>
          </div>
        ))}
      </div>
    </details>
  );
}
