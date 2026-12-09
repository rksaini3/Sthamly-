// Sthamly: Chrome extension ke liye one-click login. Agar user web par pehle se login hai,
// to yeh page token extension ke redirect URL par bhej deta hai (sirf chromiumapp.org par).
// Redirect URL aur state yahin check hote hain, taaki token kisi aur jagah na jaaye.

import { useEffect, useState } from "react";
import { useAuth } from "../auth/AuthProvider";

// Chrome extension ID 32 letters (a-p) ka hota hai.
const REDIRECT_RE = /^https:\/\/[a-p]{32}\.chromiumapp\.org\/?$/;
const STATE_RE = /^[A-Za-z0-9_-]{16,128}$/;

export function ExtensionAuthPage() {
  const { status, getSessionTokens } = useAuth();
  const [msg, setMsg] = useState("");

  const params = new URLSearchParams(window.location.search);
  const redirect = params.get("redirect") ?? "";
  const state = params.get("state") ?? "";
  const valid = REDIRECT_RE.test(redirect) && STATE_RE.test(state);

  useEffect(() => {
    if (!valid || status !== "signed_in") return;
    let cancelled = false;
    (async () => {
      const tokens = await getSessionTokens();
      if (cancelled) return;
      if (!tokens) {
        setMsg("Login nahi mila. Dobara koshish karein.");
        return;
      }
      const hash = new URLSearchParams({
        access_token: tokens.access_token,
        refresh_token: tokens.refresh_token,
        expires_at: String(tokens.expires_at),
        state,
      });
      setMsg("Extension se जोड़ा जा रहा है…");
      window.location.replace(`${redirect}#${hash.toString()}`);
    })();
    return () => {
      cancelled = true;
    };
  }, [valid, status, getSessionTokens, redirect, state]);

  if (!valid) {
    return <main style={{ padding: 24 }}>यह लिंक सही नहीं है। Extension से दोबारा login करें।</main>;
  }
  if (status === "loading") {
    return <main style={{ padding: 24 }}>लोड हो रहा है…</main>;
  }
  if (status !== "signed_in") {
    return (
      <main style={{ padding: 24 }}>
        <p>Extension से जुड़ने के लिए पहले Sthamly में login करें।</p>
        <p>
          <a href={`/login?next=${encodeURIComponent(window.location.pathname + window.location.search)}`}>
            Sthamly में login करें
          </a>
        </p>
      </main>
    );
  }
  return <main style={{ padding: 24 }}>{msg || "Extension से जोड़ा जा रहा है…"}</main>;
}
