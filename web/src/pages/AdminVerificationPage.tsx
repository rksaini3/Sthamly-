import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../auth/AuthProvider";
import {
  CATEGORY_LABEL,
  adminApproveExpert,
  adminCertificateUrl,
  adminPayoutAction,
  adminPayouts,
  adminPendingExperts,
  paiseToRupees,
  type AdminExpert,
  type AdminPayout,
} from "../api/verification";
import "./AdminVerificationPage.css";

function messageOf(err: unknown): string {
  return err instanceof Error ? err.message : "कुछ गड़बड़ हो गई।";
}

// Admin screen: sirf wahi dekh sakta hai jiski user id worker ke ADMIN_USER_IDS mein hai.
// Galat user ko worker 401 deta hai, aur yahan wahi message dikhta hai.
export function AdminVerificationPage() {
  const { status, getAccessToken } = useAuth();
  const [experts, setExperts] = useState<AdminExpert[] | null>(null);
  const [payouts, setPayouts] = useState<AdminPayout[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const token = await getAccessToken();
      if (!token) return;
      const [e, p] = await Promise.all([adminPendingExperts(token), adminPayouts(token)]);
      setExperts(e.experts);
      setPayouts(p.payouts);
      setError(null);
    } catch (err) {
      setError(messageOf(err));
    }
  }, [getAccessToken]);

  useEffect(() => {
    if (status === "signed_in") void load();
  }, [status, load]);

  async function act(id: string, action: (token: string) => Promise<unknown>, done: string): Promise<void> {
    setBusyId(id);
    setNotice(null);
    try {
      const token = await getAccessToken();
      if (!token) throw new Error("पहले लॉग-इन करें।");
      await action(token);
      setNotice(done);
      await load();
    } catch (err) {
      setNotice(messageOf(err));
    } finally {
      setBusyId(null);
    }
  }

  async function viewCertificate(expertId: string): Promise<void> {
    try {
      const token = await getAccessToken();
      if (!token) throw new Error("पहले लॉग-इन करें।");
      const { url } = await adminCertificateUrl(token, expertId);
      window.open(url, "_blank", "noopener,noreferrer");
    } catch (err) {
      setNotice(messageOf(err));
    }
  }

  if (status !== "signed_in") {
    return (
      <div className="ad-page">
        <h1>Verification Admin</h1>
        <Link to="/login" className="ad-btn">लॉग-इन करें</Link>
      </div>
    );
  }

  return (
    <div className="ad-page">
      <header className="ad-head">
        <Link to="/chat" className="ad-back">← चैट पर वापस</Link>
        <h1>Verification Admin</h1>
      </header>

      {error && <p className="ad-error" role="alert">{error}</p>}
      {notice && <p className="ad-notice" role="status">{notice}</p>}
      {experts === null && !error && <p>लोड हो रहा है…</p>}

      {experts !== null && (
        <section className="ad-card" aria-labelledby="ad-experts">
          <h2 id="ad-experts">मंज़ूरी का इंतज़ार ({experts.length})</h2>
          {experts.length === 0 && <p className="ad-muted">अभी कोई आवेदन नहीं है।</p>}
          <ul className="ad-list">
            {experts.map((e) => (
              <li key={e.id} className="ad-item">
                <strong>{e.name}</strong>
                <p className="ad-muted">
                  {CATEGORY_LABEL[e.category]} · {e.experience_years} साल · UPI: {e.upi_id}
                </p>
                {e.bio && <p>{e.bio}</p>}
                <div className="ad-actions">
                  {e.certificate_path ? (
                    <button type="button" className="ad-btn ad-btn-ghost" onClick={() => void viewCertificate(e.id)}>
                      प्रमाण-पत्र देखें
                    </button>
                  ) : (
                    <span className="ad-muted">प्रमाण-पत्र नहीं डाला</span>
                  )}
                  <button
                    type="button"
                    className="ad-btn"
                    disabled={busyId !== null}
                    onClick={() => void act(e.id, (t) => adminApproveExpert(t, e.id), "मंज़ूरी दे दी गई।")}
                  >
                    मंज़ूरी दें
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      {payouts !== null && (
        <section className="ad-card" aria-labelledby="ad-payouts">
          <h2 id="ad-payouts">Payout माँगे गए ({payouts.length})</h2>
          <p className="ad-muted">पैसा UPI से खुद भेजें, फिर “भेज दिया” दबाएँ। ग़लत हो तो “रद्द करें”।</p>
          {payouts.length === 0 && <p className="ad-muted">अभी कोई payout नहीं है।</p>}
          <ul className="ad-list">
            {payouts.map((p) => (
              <li key={p.id} className="ad-item">
                <strong>{paiseToRupees(p.amount_paise)}</strong>
                <p className="ad-muted">
                  {p.experts?.name ?? "Expert"} · UPI: {p.upi_id}
                </p>
                <div className="ad-actions">
                  <button
                    type="button"
                    className="ad-btn"
                    disabled={busyId !== null}
                    onClick={() => void act(p.id, (t) => adminPayoutAction(t, p.id, "paid"), "भेजा हुआ दर्ज हो गया।")}
                  >
                    भेज दिया
                  </button>
                  <button
                    type="button"
                    className="ad-btn ad-btn-ghost"
                    disabled={busyId !== null}
                    onClick={() => void act(p.id, (t) => adminPayoutAction(t, p.id, "reject"), "payout रद्द हो गया।")}
                  >
                    रद्द करें
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
