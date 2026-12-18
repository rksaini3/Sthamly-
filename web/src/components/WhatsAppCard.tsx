// Sthamly AI web: WhatsApp card (Settings ke andar). Code banao, WhatsApp par LINK code bhejo, chaho to hata do.

import { useEffect, useState } from "react";
import { useAuth } from "../auth/AuthProvider";
import {
  createWhatsappLinkCode,
  getWhatsappStatus,
  unlinkWhatsapp,
  WhatsappError,
  type WhatsappLinkCode,
  type WhatsappStatus,
} from "../api/whatsapp";

export function WhatsAppCard() {
  const { getAccessToken } = useAuth();
  const [status, setStatus] = useState<WhatsappStatus | null>(null);
  const [linkCode, setLinkCode] = useState<WhatsappLinkCode | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const token = await getAccessToken();
        if (!token) return;
        const s = await getWhatsappStatus(token);
        if (!cancelled) setStatus(s);
      } catch (err) {
        if (!cancelled) setError(err instanceof WhatsappError ? err.message : "WhatsApp की स्थिति नहीं मिली।");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [getAccessToken]);

  async function handleCreate(): Promise<void> {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      const token = await getAccessToken();
      if (!token) throw new WhatsappError("पहले लॉग-इन करें।");
      setLinkCode(await createWhatsappLinkCode(token));
    } catch (err) {
      setError(err instanceof WhatsappError ? err.message : "कोड नहीं बन पाया। दोबारा कोशिश करें।");
    } finally {
      setBusy(false);
    }
  }

  async function handleUnlink(): Promise<void> {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      const token = await getAccessToken();
      if (!token) throw new WhatsappError("पहले लॉग-इन करें।");
      await unlinkWhatsapp(token);
      setStatus({ linked: false, last4: null });
      setLinkCode(null);
    } catch (err) {
      setError(err instanceof WhatsappError ? err.message : "WhatsApp नहीं हटा। दोबारा कोशिश करें।");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="card" aria-labelledby="whatsapp-title">
      <h2 id="whatsapp-title">WhatsApp</h2>
      <p>WhatsApp पर टेक्स्ट, फोटो या वॉइस भेजकर Sthamly चलाएँ।</p>

      {status?.linked ? (
        <>
          <p>जुड़ा हुआ नंबर: ****{status.last4}</p>
          <button type="button" className="btn-ghost" onClick={() => void handleUnlink()} disabled={busy}>
            WhatsApp हटाएँ
          </button>
        </>
      ) : (
        <>
          <button type="button" className="btn-ghost" onClick={() => void handleCreate()} disabled={busy}>
            WhatsApp जोड़ने का कोड बनाएँ
          </button>
          {linkCode ? (
            <div role="status">
              <p>
                WhatsApp पर Sthamly के नंबर को यह भेजें: <strong>LINK {linkCode.code}</strong>
              </p>
              <p>कोड 10 मिनट में खत्म होगा।</p>
            </div>
          ) : null}
        </>
      )}

      {error ? (
        <p role="alert" className="error">
          {error}
        </p>
      ) : null}
    </section>
  );
}
