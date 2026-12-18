// Sthamly AI web: /api-docs. Optimization API ka public dastavez (login zaroori nahi).
// Sab hisaab classical code se hai. Koi AI ya quantum claim nahi.

import { API_BASE } from "../lib/apiBase";
import "../components/ApiKeys.css";

const BASE = API_BASE;

const ROUTE_EXAMPLE = `curl -X POST "${BASE}/v1/optimize/route" \\
  -H "Authorization: Bearer sk_sthamly_XXXXXXXX" \\
  -H "Content-Type: application/json" \\
  -d '{"metric":"plane","stops":[
        {"name":"A","x":0,"y":0},
        {"name":"B","x":4,"y":0},
        {"name":"C","x":4,"y":3},
        {"name":"D","x":0,"y":3}]}'`;

const KNAPSACK_EXAMPLE = `curl -X POST "${BASE}/v1/optimize/knapsack" \\
  -H "Authorization: Bearer sk_sthamly_XXXXXXXX" \\
  -H "Content-Type: application/json" \\
  -d '{"budget":500,"items":[
        {"name":"Saree","cost":300,"value":420},
        {"name":"Kurta","cost":200,"value":260},
        {"name":"Dupatta","cost":150,"value":180}]}'`;

const SCHEDULE_EXAMPLE = `curl -X POST "${BASE}/v1/optimize/schedule" \\
  -H "Authorization: Bearer sk_sthamly_XXXXXXXX" \\
  -H "Content-Type: application/json" \\
  -d '{"jobs":[
        [{"machine":1,"time":3},{"machine":2,"time":2}],
        [{"machine":2,"time":4},{"machine":1,"time":1}]]}'`;

const ROUTE_RESPONSE = `{
  "order": ["A", "B", "C", "D"],
  "order_index": [0, 1, 2, 3],
  "distance": 14,
  "start_distance": 14,
  "saving_percent": 0,
  "unit": "unit",
  "note": "Doori seedhi hawai rekha ki hai, sadak ki nahi."
}`;

export function ApiDocsPage() {
  return (
    <main className="api-docs">
      <h1>Sthamly Platform</h1>
      <p>
        यह API तीन काम करती है: छोटे रूट का क्रम तय करना, बजट में सबसे अच्छा सामान चुनना, और मशीनों पर
        काम का शेड्यूल बनाना। हिसाब पूरी तरह classical एल्गोरिदम से होता है, कोई AI या quantum दावा नहीं।
      </p>

      <h2>शुरू कैसे करें</h2>
      <ol>
        <li>
          लॉग-इन करके <strong>सेटिंग्स</strong> में “API keys” वाले हिस्से से नई key बनाएँ।
        </li>
        <li>
          हर request में header भेजें: <code>Authorization: Bearer sk_sthamly_…</code>
        </li>
        <li>Body JSON में भेजें, और जवाब JSON में मिलेगा।</li>
      </ol>
      <p className="small">
        Key सिर्फ़ बनाते समय एक बार दिखती है। उसे सुरक्षित रखें। Key लीक हो जाए तो सेटिंग्स से उसे हटा दें।
      </p>

      <h2>बेस URL और सीमाएँ</h2>
      <p className="small">
        अभी का बेस URL: <code>{BASE}</code> (सभी उदाहरण इसी पर हैं)।
      </p>
      <table>
        <thead>
          <tr>
            <th>आइटम</th>
            <th>सीमा</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>रोज़ की कॉल (Free और Plus, एक key पर)</td>
            <td>200</td>
          </tr>
          <tr>
            <td>महीने की कॉल (Pro, एक user पर)</td>
            <td>5,000</td>
          </tr>
          <tr>
            <td>महीने की कॉल (Super, एक user पर)</td>
            <td>20,000</td>
          </tr>
          <tr>
            <td>प्रति मिनट (एक key पर)</td>
            <td>30</td>
          </tr>
          <tr>
            <td>Route: stops</td>
            <td>2 से 30</td>
          </tr>
          <tr>
            <td>Knapsack: items / budget</td>
            <td>1 से 40 items; budget 100000 तक</td>
          </tr>
          <tr>
            <td>Schedule: jobs / machines</td>
            <td>1 से 10 jobs; 10 machines तक</td>
          </tr>
          <tr>
            <td>Request body</td>
            <td>64 KB तक</td>
          </tr>
          <tr>
            <td>एक user की active keys</td>
            <td>5 तक</td>
          </tr>
        </tbody>
      </table>
      <p className="small">
        सीमा पार होने पर API 429 लौटाती है। रोज़ की गिनती हर दिन और महीने की गिनती हर महीने की पहली तारीख (UTC) को रीसेट होती है।
      </p>
      <p>
        <strong>API वॉलेट:</strong> Pro या Super की महीने की सीमा खत्म होने पर हर सफल कॉल ₹0.20 API वॉलेट से कटती है।
        वॉलेट में ₹100 (500 कॉल) डाले जा सकते हैं। बैलेंस कम हो तो API 429 लौटाती है। Settings में वॉलेट का बैलेंस दिखता है।
      </p>

      <h2>Route: सबसे छोटा क्रम</h2>
      <p>
        <code>POST /v1/optimize/route</code>। <code>metric</code> में <code>plane</code> (डिफ़ॉल्ट, x और y
        सीधे दूरी के लिए) या <code>geo</code> (x = अक्षांश, y = देशांतर, दूरी km में)।
      </p>
      <pre>
        <code>{ROUTE_EXAMPLE}</code>
      </pre>
      <p>जवाब का नमूना:</p>
      <pre>
        <code>{ROUTE_RESPONSE}</code>
      </pre>
      <p className="small">
        यह nearest-neighbour और 2-opt सुधार से मिला अच्छा रूट है, सबसे छोटा होने की गारंटी नहीं। दूरी सीधी
        रेखा की है, सड़क की नहीं।
      </p>

      <h2>Knapsack: बजट में चुनाव</h2>
      <p>
        <code>POST /v1/optimize/knapsack</code>। <code>items</code> में हर आइटम का <code>cost</code> (पूरा
        संख्या, 1 या ज़्यादा) और <code>value</code> होना चाहिए।
      </p>
      <pre>
        <code>{KNAPSACK_EXAMPLE}</code>
      </pre>
      <p className="small">
        यह exact dynamic programming से हल होता है, इसलिए बजट के अंदर सबसे ज़्यादा value मिलती है।
      </p>

      <h2>Schedule: मशीन पर काम का क्रम</h2>
      <p>
        <code>POST /v1/optimize/schedule</code>। हर job ऑपरेशनों की list है, और हर ऑपरेशन में{" "}
        <code>machine</code> (1 से शुरू) और <code>time</code> (1 या ज़्यादा) होता है।
      </p>
      <pre>
        <code>{SCHEDULE_EXAMPLE}</code>
      </pre>
      <p>
        जवाब में <code>makespan</code> (कुल समय), <code>greedy_makespan</code> और <code>sequence</code> मिलते
        हैं। एक ही input पर हमेशा वही नतीजा आता है।
      </p>

      <h2>गड़बड़ी के जवाब</h2>
      <p>
        गलती होने पर JSON में <code>error.code</code> और <code>error.message</code> मिलते हैं, जैसे{" "}
        <code>{"{ \"error\": { \"code\": \"bad_request\", \"message\": \"…\" } }"}</code>।
      </p>
    </main>
  );
}
