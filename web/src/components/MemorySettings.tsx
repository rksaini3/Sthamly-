// Sthamly AI web: "सहेजी गई बातें" (याददाश्त). User खुद देखता, जोड़ता और हटाता है।
// Chat में सिर्फ तब जाती हैं जब settings में "याददाश्त चालू" हो।
import { useEffect, useState, type FormEvent } from "react";
import { useAuth } from "../auth/AuthProvider";
import { addMemory, deleteMemory, listMemories, type MemoryItem } from "../api/client";

const MAX_CHARS = 300;

export function MemorySettings() {
  const { getAccessToken } = useAuth();
  const [items, setItems] = useState<MemoryItem[]>([]);
  const [limit, setLimit] = useState(100);
  const [enabled, setEnabled] = useState(false);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  async function reload(): Promise<void> {
    const token = await getAccessToken();
    if (!token) return;
    const res = await listMemories(token);
    setItems(res.memories);
    setEnabled(res.enabled);
    setLimit(res.limit);
  }

  useEffect(() => {
    void reload().catch(() => setMsg("सहेजी गई बातें अभी नहीं आ पाईं।"));
    // getAccessToken स्थिर है; पहली बार लोड करना काफ़ी है।
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function onAdd(e: FormEvent<HTMLFormElement>): Promise<void> {
    e.preventDefault();
    const text = draft.trim();
    if (text.length === 0 || busy) return;
    setBusy(true);
    setMsg(null);
    try {
      const token = await getAccessToken();
      if (!token) throw new Error("login");
      await addMemory(token, text);
      setDraft("");
      await reload();
      setMsg("बात सहेज ली गई।");
    } catch (err) {
      setMsg(err instanceof Error && err.message !== "login" ? err.message : "बात सहेजी नहीं जा सकी।");
    } finally {
      setBusy(false);
    }
  }

  async function onDelete(id: string): Promise<void> {
    if (busy) return;
    setBusy(true);
    setMsg(null);
    try {
      const token = await getAccessToken();
      if (!token) throw new Error("login");
      await deleteMemory(token, id);
      await reload();
    } catch {
      setMsg("बात हटाई नहीं जा सकी।");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="memory-settings">
      <p className="muted small">
        {enabled
          ? "याददाश्त चालू है: नीचे की बातें चैट में इस्तेमाल होती हैं।"
          : "याददाश्त बंद है: नीचे की बातें चैट में इस्तेमाल नहीं होतीं। आप फिर भी इन्हें देख और हटा सकते हैं।"}
      </p>
      <p className="muted small">
        चैट में लिखें "याद रखो: ..." तो बात यहाँ सहेजी जाएगी। ({items.length}/{limit})
      </p>

      <form onSubmit={onAdd} className="memory-add">
        <input
          type="text"
          value={draft}
          maxLength={MAX_CHARS}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="जैसे: मेरी दुकान सुबह 9 बजे खुलती है"
          aria-label="नई बात"
          disabled={busy}
        />
        <button type="submit" disabled={busy || draft.trim().length === 0}>
          सहेजें
        </button>
      </form>

      {msg !== null && <p className="muted small" role="status">{msg}</p>}

      {items.length === 0 ? (
        <p className="muted small">अभी कोई बात सहेजी नहीं गई।</p>
      ) : (
        <ul className="memory-list">
          {items.map((m) => (
            <li key={m.id}>
              <span>{m.content}</span>
              <button type="button" onClick={() => void onDelete(m.id)} disabled={busy} aria-label="यह बात हटाएँ">
                हटाएँ
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
