// Sthamly AI web: Team invite link kholne par (/join?token=...). Login ke baad sangathan mein judta hai.
import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { OrgError, acceptOrgInvite } from "../api/org";
import { useAuth } from "../auth/AuthProvider";
import "./TeamPage.css";

export function JoinPage() {
  const { getAccessToken } = useAuth();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const [error, setError] = useState<string | null>(null);
  const token = params.get("token") ?? "";

  useEffect(() => {
    if (!token) {
      setError("Link galat hai।");
      return;
    }
    let cancelled = false;
    void (async () => {
      try {
        const access = await getAccessToken();
        if (!access) throw new OrgError(401, "पहले लॉग-इन करें।");
        await acceptOrgInvite(access, token);
        if (!cancelled) navigate("/team", { replace: true });
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : "कुछ गड़बड़ हो गई।");
      }
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  return (
    <main className="team-page">
      <h1>संगठन में शामिल हों</h1>
      {error ? (
        <p className="team-error" role="alert">{error}</p>
      ) : (
        <p>जोड़ा जा रहा है…</p>
      )}
    </main>
  );
}
