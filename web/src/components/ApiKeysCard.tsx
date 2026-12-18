// Sthamly AI web: API keys card (Settings ke andar). Key banao, list dekho, revoke karo.
// Plain key sirf ek baar dikhti hai. Band karne ke baad wapas nahi milti.

import { useEffect, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { ApiKeyError, createApiKey, listApiKeys, revokeApiKey, type ApiKeyRow, type ApiMonthlyUsage } from "../api/keys";
import { buyTopup } from "../api/billing";
import { useAuth } from "../auth/AuthProvider";
import "./ApiKeys.css";

const NAME_MAX = 60;

function formatDate(iso: string | null): string {
  if (!iso) return "कभी नहीं";
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? "—" : d.toLocaleDateString("hi-IN");
}

export function ApiKeysCard() {
  const { getAccessToken } = useAuth();
  const [keys, setKeys] = useState<ApiKeyRow[] | null>(null);
  const [monthly, setMonthly] = useState<ApiMonthlyUsage | null>(null);
  const [walletPaise, setWalletPaise] = useState<number | null>(null);
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [newKey, setNewKey] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  async function load(): Promise<void> {
    try {
      const token = await getAccessToken();
      if (!token) throw new ApiKeyError(401, "पहले लॉग-इन करें।");
      const data = await listApiKeys(token);
      setKeys(data.keys);
      setMonthly(data.monthly);
      setWalletPaise(data.wallet_paise);
    } catch (err) {
      setError(err instanceof Error ? err.message : "कुछ गड़बड़ हो गई।");
    }
  }

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleCreate(e: FormEvent<HTMLFormElement>): Promise<void> {
    e.preventDefault();
    const trimmed = name.trim();
    if (trimmed.length === 0) {
      setError("Key का नाम लिखें।");
      return;
    }
    setBusy(true);
    setError(null);
    setCopied(false);
    try {
      const token = await getAccessToken();
      if (!token) throw new ApiKeyError(401, "पहले लॉग-इन करें।");
      const created = await createApiKey(token, trimmed);
      setNewKey(created.key);
      setName("");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Key नहीं बन पाई।");
    } finally {
      setBusy(false);
    }
  }

  async function handleRevoke(id: string): Promise<void> {
    setBusy(true);
    setError(null);
    try {
      const token = await getAccessToken();
      if (!token) throw new ApiKeyError(401, "पहले लॉग-इन करें।");
      await revokeApiKey(token, id);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Key हटाई नहीं जा सकी।");
    } finally {
      setBusy(false);
    }
  }

  async function handleCopy(value: string): Promise<void> {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
    } catch {
      setCopied(false);
      setError("कॉपी नहीं हो पाया। Key को हाथ से चुनकर कॉपी करें।");
    }
  }

  return (
    <section className="card" aria-labelledby="api-keys-title">
      <h2 id="api-keys-title">API keys</h2>
      <p className="muted small">
        अपने प्रोग्राम से Sthamly के ऑप्टिमाइज़र चलाने के लिए key बनाएँ। हर दिन 200 कॉल तक मुफ़्त।{" "}
        <Link to="/api-docs">API दस्तावेज़ देखें</Link>
      </p>

      {newKey !== null && (
        <div className="api-key-once" role="status">
          <p className="small">
            <strong>यह key अभी ही कॉपी करें।</strong> बंद करने के बाद यह दोबारा नहीं दिखेगी।
          </p>
          <code className="api-key-value">{newKey}</code>
          <div className="api-key-actions">
            <button type="button" className="btn-ghost" onClick={() => void handleCopy(newKey)}>
              {copied ? "कॉपी हो गई" : "कॉपी करें"}
            </button>
            <button
              type="button"
              className="btn-ghost"
              onClick={() => {
                setNewKey(null);
                setCopied(false);
              }}
            >
              समझ गया, बंद करें
            </button>
          </div>
        </div>
      )}

      <form className="settings-form" onSubmit={(e) => void handleCreate(e)}>
        <label className="auth-field">
          <span>Key का नाम</span>
          <input
            type="text"
            value={name}
            maxLength={NAME_MAX}
            placeholder="जैसे: मेरी वेबसाइट"
            onChange={(e) => setName(e.target.value)}
            disabled={busy}
          />
        </label>
        <button type="submit" className="btn-primary" disabled={busy}>
          नई key बनाएँ
        </button>
      </form>

      {error !== null && (
        <p className="error small" role="alert">
          {error}
        </p>
      )}

      {keys === null && error === null && <p className="muted small">लोड हो रहा है…</p>}

      {monthly !== null && (
        <p className="muted small">
          {monthly.cap !== null
            ? `इस महीने: ${monthly.used} / ${monthly.cap} calls`
            : `इस महीने: ${monthly.used} calls (आपके प्लान में रोज़ की सीमा लागू है)`}
        </p>
      )}
      {walletPaise !== null && (
        <p className="muted small">
          API वॉलेट: ₹{(walletPaise / 100).toFixed(2)} (हर call ₹0.20)
          <button
            type="button"
            className="btn-ghost"
            onClick={async () => {
              try {
                const token = await getAccessToken();
                if (!token) throw new ApiKeyError(401, "पहले लॉग-इन करें।");
                await buyTopup(token, "apiwallet");
                setError(null);
              } catch (err) {
                setError(err instanceof Error ? err.message : "कुछ गड़बड़ हो गई।");
              }
            }}
          >
            ₹100 वॉलेट में डालें
          </button>
          <span className="muted small"> भुगतान के बाद बैलेंस कुछ पल में दिखेगा।</span>
        </p>
      )}
      {keys !== null && keys.length === 0 && <p className="muted small">अभी कोई key नहीं है।</p>}

      {keys !== null && keys.length > 0 && (
        <ul className="api-key-list">
          {keys.map((k) => (
            <li key={k.id} className="api-key-item">
              <div>
                <strong>{k.name}</strong>
                <div className="muted small">
                  <code>{k.key_prefix}…</code> · बनाई: {formatDate(k.created_at)} · आख़िरी उपयोग:{" "}
                  {formatDate(k.last_used_at)}
                </div>
              </div>
              <button type="button" className="btn-danger" onClick={() => void handleRevoke(k.id)} disabled={busy}>
                हटाएँ
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
