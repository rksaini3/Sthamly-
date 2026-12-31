// Sthamly web: baatcheet ke end par "बातचीत का सार" button. User ke tap par hi AI summary banti hai।
import { useState } from "react";
import { fetchInsights, insightsToText, type Insights } from "../api/insights";
import { downloadText } from "../lib/exportChat";
import { BottomSheet } from "./BottomSheet";
import "./InsightsButton.css";

interface Props {
  conversationId: string;
  getAccessToken: () => Promise<string | null>;
}

export function InsightsButton({ conversationId, getAccessToken }: Props) {
  const [busy, setBusy] = useState(false);
  const [data, setData] = useState<Insights | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  async function run() {
    if (busy) return;
    setBusy(true);
    setErr(null);
    try {
      const token = await getAccessToken();
      if (!token) throw new Error("login");
      const res = await fetchInsights(token, conversationId);
      setData(res.insights);
    } catch {
      setErr("सार नहीं बन सका। थोड़ी देर बाद फिर कोशिश करें।");
    } finally {
      setBusy(false);
    }
  }

  async function copy() {
    if (!data) return;
    try {
      await navigator.clipboard.writeText(insightsToText(data));
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard nahi mila: kuch nahi karte।
    }
  }

  return (
    <div className="ins-wrap">
      <button type="button" className="ins-btn" onClick={() => void run()} disabled={busy}>
        {busy ? "सार बन रहा है…" : "बातचीत का सार बनाएँ"}
      </button>
      {err && <p className="ins-err" role="status">{err}</p>}
      {data && (
        <BottomSheet title="बातचीत का सार" onClose={() => setData(null)}>
          <div className="ins-body">
            <h3>{data.title}</h3>
            <p>{data.summary}</p>
            {data.key_points.length > 0 && (
              <>
                <h4>मुख्य बातें</h4>
                <ul>{data.key_points.map((x, i) => <li key={i}>{x}</li>)}</ul>
              </>
            )}
            {data.next_steps.length > 0 && (
              <>
                <h4>अगले कदम</h4>
                <ul>{data.next_steps.map((x, i) => <li key={i}>{x}</li>)}</ul>
              </>
            )}
            {data.insights.length > 0 && (
              <>
                <h4>सीख</h4>
                <ul>{data.insights.map((x, i) => <li key={i}>{x}</li>)}</ul>
              </>
            )}
            <div className="ins-actions">
              <button type="button" className="ins-btn" onClick={() => void copy()}>
                {copied ? "कॉपी हो गया" : "कॉपी करें"}
              </button>
              <button
                type="button"
                className="ins-btn"
                onClick={() => downloadText(`sthamly-saar-${Date.now()}`, insightsToText(data))}
              >
                टेक्स्ट में सेव करें
              </button>
            </div>
            <p className="ins-note">यह सार सिर्फ़ आपके लिए है। इसे कहीं सेव नहीं किया गया है।</p>
          </div>
        </BottomSheet>
      )}
    </div>
  );
}
