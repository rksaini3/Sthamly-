// "हमारे ऐप्स": आपके रोल के जरूरी ऐप्स सबसे ऊपर, बाकी सर्च से। Login zaroori।
import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../auth/AuthProvider";
import { connectApp, disconnectApp, listApps, listConnectedApps, type AppItem } from "../api/apps";
import { ApiClientError } from "../api/client";
import { readPrefs, type PickableRole } from "../lib/prefs";
import { pluginsForRole, TOOLS_ENABLED } from "../lib/plugins";
import { listCustomTools, type CustomTool } from "../api/customTools";
import "./AppsPage.css";
import { AppLogo } from "../components/AppLogo";

const ROLE_LABEL: Record<PickableRole, string> = {
  writer: "राइटर",
  general: "सामान्य",
  seller: "बिज़नेस",
  shop: "दुकान",
  creator: "क्रिएटर",
  farmer: "किसान",
  financial: "वित्त",
  study: "स्टूडेंट",
  tutor: "कॉलेज ट्यूटर",
  legal: "कानूनी",
  govt: "सरकारी काम",
  developer: "डेवलपर",
  research: "रिसर्च",
};

const ROLES = Object.keys(ROLE_LABEL) as PickableRole[];

export function AppsPage() {
  const { getAccessToken } = useAuth();
  const [customTools, setCustomTools] = useState<CustomTool[]>([]);
  const [role, setRole] = useState<PickableRole>(() => readPrefs().roles[0] ?? "general");
  const [search, setSearch] = useState("");
  const [items, setItems] = useState<AppItem[]>([]);
  const [configured, setConfigured] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busySlug, setBusySlug] = useState<string | null>(null);
  const [connected, setConnected] = useState<Set<string>>(new Set());
  // Hatane se pehle pakka karwane ke liye: pehla tap "हटाएँ?" dikhata hai, dusra asli hatata hai।
  const [confirmSlug, setConfirmSlug] = useState<string | null>(null);
  const reqId = useRef(0);

  // Jud chuke apps: page khulne par, aur connect window se wapas aane par (focus) dobara.
  const loadConnected = useCallback(async () => {
    try {
      const token = await getAccessToken();
      if (!token) return;
      const res = await listConnectedApps(token);
      setConnected(new Set(res.toolkits));
    } catch {
      // status optional hai: button "जोड़ें" hi rahega
    }
  }, [getAccessToken]);

  useEffect(() => {
    void loadConnected();
    window.addEventListener("focus", loadConnected);
    return () => window.removeEventListener("focus", loadConnected);
  }, [loadConnected]);

  // Search ko 300ms ruk kar bhejta hai, aur purane jawab ko chhod deta hai।
  useEffect(() => {
    const id = ++reqId.current;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setLoading(true);
      setError(null);
      try {
        const token = await getAccessToken();
        if (!token) throw new Error("no-token");
        const page = await listApps({ token, role, search, signal: controller.signal });
        if (id !== reqId.current) return;
        setItems(page.items);
        setConfigured(page.configured);
      } catch (err) {
        if (controller.signal.aborted) return;
        setError("ऐप्स अभी नहीं लाए जा सके। थोड़ी देर बाद कोशिश करें।");
      } finally {
        if (id === reqId.current) setLoading(false);
      }
    }, 300);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [role, search, getAccessToken]);

  const onConnect = useCallback(
    async (slug: string) => {
      setNotice(null);
      setBusySlug(slug);
      // Popup blocker: window.open async await ke baad chalega to browser use block karta hai.
      // Isliye click ke turant baad khaali tab khol lo, aur jawab aane par uska address badlo.
      const pending = window.open("", "_blank");
      if (pending) pending.opener = null;
      try {
        const token = await getAccessToken();
        if (!token) throw new Error("no-token");
        const res = await connectApp(token, slug);
        if (res.ok && res.connect_url) {
          if (pending) pending.location.href = res.connect_url;
          else window.location.href = res.connect_url;
        } else {
          const target = res.setup_url ?? null;
          if (pending) {
            if (target) pending.location.href = target;
            else pending.close();
          }
          setNotice(res.message ?? "अभी यह ऐप नहीं जुड़ सकता।");
        }
      } catch (err) {
        pending?.close();
        // Asli karan (code) dikhao, taaki problem pakdi ja sake.
        const code = err instanceof ApiClientError ? err.code : "unknown";
        setNotice(`कनेक्ट नहीं हो पाया। (कोड: ${code})`);
      } finally {
        setBusySlug(null);
      }
    },
    [getAccessToken],
  );

  const onDisconnect = useCallback(
    async (slug: string) => {
      setNotice(null);
      setBusySlug(slug);
      try {
        const token = await getAccessToken();
        if (!token) throw new Error("no-token");
        await disconnectApp(token, slug);
        setConfirmSlug(null);
        setNotice("ऐप हटा दिया गया।");
      } catch (err) {
        const code = err instanceof ApiClientError ? err.code : "unknown";
        setNotice(`ऐप नहीं हट पाया। (कोड: ${code})`);
      } finally {
        setBusySlug(null);
        void loadConnected();
      }
    },
    [getAccessToken, loadConnected],
  );

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const token = await getAccessToken();
        if (!token) return;
        const res = await listCustomTools(token);
        if (alive) setCustomTools(res.tools);
      } catch {
        // custom tools optional: fail hone par bhi ऐप्स dikhte hain
      }
    })();
    return () => {
      alive = false;
    };
  }, [getAccessToken]);

  const q = search.trim();
  const customItems = customTools.filter((t) => !q || t.name.includes(q));
  const toolItems = pluginsForRole(role).filter((p) => !search.trim() || p.title.includes(search.trim()));
  return (
    <main className="ap">
      <header className="ap-head">
        <Link to="/chat" className="ap-back">← चैट</Link>
        <h1>हमारे ऐप्स</h1>
      </header>
      <p className="ap-sub">आपके एजेंट के जरूरी ऐप्स ऊपर हैं। बाकी ऐप्स खोजें।</p>

      <div className="ap-controls">
        <label className="ap-role">
          <span>एजेंट</span>
          <select value={role} onChange={(e) => setRole(e.target.value as PickableRole)}>
            {ROLES.map((r) => (
              <option key={r} value={r}>{ROLE_LABEL[r]}</option>
            ))}
          </select>
        </label>
        <input
          type="search"
          className="ap-search"
          placeholder="ऐप खोजें (जैसे Gmail, Shopify, Notion)"
          aria-label="ऐप खोजें"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>


      {!configured && <p className="ap-note">यह सुविधा अभी सेट-अप हो रही है।</p>}
      {notice && <p className="ap-note" role="status">{notice}</p>}
      {error && <p className="ap-error" role="alert">{error}</p>}
      {loading && items.length === 0 && <p className="ap-note">लोड हो रहा है…</p>}
      {!loading && items.length === 0 && !error && configured && (
        <p className="ap-note">कोई ऐप नहीं मिला।</p>
      )}

      <ul className="ap-grid">
        {items.map((app) => (
          <li key={app.slug} className={`ap-card${app.featured ? " ap-card--featured" : ""}`}>
            <div className="ap-logo" aria-hidden="true">
              <AppLogo slug={app.slug} name={app.name} hasLogo={app.logo !== null} />
            </div>
            <div className="ap-info">
              <strong>{app.name}</strong>
              {app.categories.length > 0 && <span className="ap-cat">{app.categories.join(" · ")}</span>}
            </div>
            {connected.has(app.slug) ? (
              confirmSlug === app.slug ? (
                <div className="ap-confirm">
                  <span>हटाएँ?</span>
                  <button
                    type="button"
                    className="ap-remove"
                    onClick={() => onDisconnect(app.slug)}
                    disabled={busySlug === app.slug}
                  >
                    {busySlug === app.slug ? "हट रहा है…" : "हाँ, हटाएँ"}
                  </button>
                  <button type="button" className="ap-cancel" onClick={() => setConfirmSlug(null)} disabled={busySlug === app.slug}>
                    रद्द
                  </button>
                </div>
              ) : (
                <div className="ap-connected-wrap">
                  <span className="ap-connected" aria-label="जुड़ गया">✓ जुड़ा</span>
                  <button type="button" className="ap-remove-link" onClick={() => setConfirmSlug(app.slug)}>
                    हटाएँ
                  </button>
                </div>
              )
            ) : (
              <button
                type="button"
                className="ap-connect"
                onClick={() => onConnect(app.slug).then(() => loadConnected())}
                disabled={busySlug === app.slug}
              >
                {busySlug === app.slug ? "रुकें…" : "जोड़ें"}
              </button>
            )}
          </li>
        ))}
        {TOOLS_ENABLED && customItems.map((t) => (
          <li key={`custom-${t.id}`} className="ap-card ap-card--tool">
            <Link to={`/custom-tool/${t.id}`} className="ap-tool-link">
              <div className="ap-logo ap-logo--tool" aria-hidden="true">{t.name.charAt(0)}</div>
              <div className="ap-info">
                <strong>{t.name}</strong>
                <span className="ap-cat">अपना टूल</span>
              </div>
              <span className="ap-open">खोलें</span>
            </Link>
          </li>
        ))}
        {TOOLS_ENABLED && <li key="new-custom-tool" className="ap-card ap-card--tool">
          <Link to="/custom-tool/new" className="ap-tool-link">
            <div className="ap-logo ap-logo--tool" aria-hidden="true">+</div>
            <div className="ap-info">
              <strong>नया टूल बनाएँ</strong>
              <span className="ap-cat">नाम, इनपुट और AI का नियम</span>
            </div>
            <span className="ap-open">बनाएँ</span>
          </Link>
        </li>}
        {TOOLS_ENABLED && toolItems.map((p) => (
          <li key={`tool-${p.id}`} className="ap-card ap-card--tool">
            <Link to={`/plugins?tool=${p.id}`} className="ap-tool-link">
              <div className="ap-logo ap-logo--tool" aria-hidden="true">{p.title.charAt(0)}</div>
              <div className="ap-info">
                <strong>{p.title}</strong>
                <span className="ap-cat">{p.hint}</span>
              </div>
              <span className="ap-open">खोलें</span>
            </Link>
          </li>
        ))}
      </ul>
    </main>
  );
}
