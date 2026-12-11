// Sthamly admin: ऐप की समीक्षाएँ देखें और सार्वजनिक करने की मंज़ूरी दें। सिर्फ़ ADMIN_USER_IDS वाले यूज़र।
import { useEffect, useState } from "react";
import { adminListAppReviews, adminSetAppReviewPublic, type AdminAppReview } from "../api/client";
import { useAuth } from "../auth/AuthProvider";
import "./AdminVerificationPage.css";

export function AdminAppReviewsPage() {
  const { getAccessToken } = useAuth();
  const [rows, setRows] = useState<AdminAppReview[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  useEffect(() => {
    void (async () => {
      try {
        const token = await getAccessToken();
        if (!token) throw new Error("no token");
        const res = await adminListAppReviews(token);
        setRows(res.reviews);
      } catch {
        setError("सूची नहीं खुली। क्या आप admin हैं?");
      }
    })();
  }, [getAccessToken]);

  async function toggle(row: AdminAppReview) {
    setBusyId(row.id);
    try {
      const token = await getAccessToken();
      if (!token) throw new Error("no token");
      const next = !row.is_public;
      await adminSetAppReviewPublic(token, row.id, next);
      setRows((prev) => prev.map((r) => (r.id === row.id ? { ...r, is_public: next } : r)));
    } catch {
      setError("बदलाव सेव नहीं हुआ।");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <main className="admin-page">
      <h1>ऐप की समीक्षाएँ</h1>
      {error && <p role="alert">{error}</p>}
      <p>सिर्फ़ वही समीक्षाएँ सार्वजनिक होंगी जिनमें आप मंज़ूरी दें। नाम या ईमेल नहीं दिखाया जाता।</p>
      <ul className="admin-list">
        {rows.map((r) => (
          <li key={r.id} className="admin-card">
            <div>
              <strong>{"★".repeat(r.rating)}</strong>{" "}
              <span>{new Date(r.updated_at).toLocaleDateString("hi-IN")}</span>
            </div>
            <p>{r.comment ?? <em>कमेंट नहीं</em>}</p>
            <button type="button" disabled={busyId === r.id} onClick={() => void toggle(r)}>
              {r.is_public ? "सार्वजनिक है, छिपाएँ" : "सार्वजनिक करें"}
            </button>
          </li>
        ))}
      </ul>
      {rows.length === 0 && !error && <p>अभी कोई समीक्षा नहीं।</p>}
    </main>
  );
}
