// Sthamly side panel: login (Supabase REST), page ka text padhna, aur worker se jawab lena.
const KEY = "sthamly_session";
const $ = (id) => document.getElementById(id);
const show = (id, on) => $(id).classList.toggle("hidden", !on);
const setStatus = (t) => ($("status").textContent = t);

async function loadSession() {
  const { [KEY]: s } = await chrome.storage.local.get(KEY);
  return s || null;
}
async function saveSession(s) {
  await chrome.storage.local.set({ [KEY]: s });
}
async function clearSession() {
  await chrome.storage.local.remove(KEY);
}

async function supaRefresh(refreshToken) {
  const res = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=refresh_token`, {
    method: "POST",
    headers: { apikey: SUPABASE_ANON_KEY, "Content-Type": "application/json" },
    body: JSON.stringify({ refresh_token: refreshToken }),
  });
  if (!res.ok) throw new Error("refresh");
  const j = await res.json();
  return { access_token: j.access_token, refresh_token: j.refresh_token, expires_at: Date.now() + (j.expires_in ?? 3600) * 1000 };
}

// Token purana ho to refresh karta hai.
async function validToken() {
  const s = await loadSession();
  if (!s) return null;
  if (s.expires_at - Date.now() > 60_000) return s.access_token;
  try {
    const fresh = await supaRefresh(s.refresh_token);
    await saveSession(fresh);
    return fresh.access_token;
  } catch {
    await clearSession();
    return null;
  }
}

async function render() {
  const token = await validToken();
  show("login", !token);
  show("main", !!token);
  if (token) {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    $("pageTitle").textContent = tab?.title || "";
  }
}

// One-click login: site tab ke bajay Chrome ki chhoti login window khulti hai.
// Site par login hai to token apne aap wapas aata hai aur window band ho jaati hai.
$("loginBtn").addEventListener("click", async () => {
  $("loginMsg").textContent = "";
  const redirect = chrome.identity.getRedirectURL();
  const stateBytes = crypto.getRandomValues(new Uint8Array(16));
  const state = Array.from(stateBytes, (b) => b.toString(16).padStart(2, "0")).join("");
  const url = `${SITE_URL}/extension-auth?redirect=${encodeURIComponent(redirect)}&state=${state}`;
  try {
    const responseUrl = await chrome.identity.launchWebAuthFlow({ url, interactive: true });
    const params = new URLSearchParams(new URL(responseUrl).hash.slice(1));
    if (params.get("state") !== state || !params.get("access_token")) {
      $("loginMsg").textContent = "Login पूरा नहीं हुआ। दोबारा कोशिश करें।";
      return;
    }
    await saveSession({
      access_token: params.get("access_token"),
      refresh_token: params.get("refresh_token"),
      expires_at: Number(params.get("expires_at")) || Date.now() + 3600_000,
    });
    render();
  } catch {
    $("loginMsg").textContent = "Login रद्द हो गया। Sthamly में login करके दोबारा कोशिश करें।";
  }
});

$("logout").addEventListener("click", async () => {
  await clearSession();
  render();
});

// Active tab ka main text. Scripts sirf click par chalti hain.
async function pageContent() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab?.id) throw new Error("no-tab");
  const [result] = await chrome.scripting.executeScript({
    target: { tabId: tab.id },
    func: () => {
      const root = document.querySelector("article, main, [role=main]") || document.body;
      return { url: location.href, title: document.title, text: (root?.innerText || "").replace(/\n{3,}/g, "\n\n") };
    },
  });
  return result.result;
}

async function ask(question) {
  const token = await validToken();
  if (!token) return render();
  const page = await pageContent();
  if (!page?.text?.trim()) {
    setStatus("इस page पर पढ़ने लायक text नहीं मिला।");
    return;
  }
  $("summarize").disabled = true;
  $("ask").disabled = true;
  setStatus("Sthamly सोच रहा है…");
  $("answer").textContent = "";
  try {
    const res = await fetch(`${API_BASE}/api/extension/ask`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({ url: page.url, title: page.title, text: page.text.slice(0, 20000), question }),
    });
    const j = await res.json().catch(() => ({}));
    if (res.status === 401) {
      await clearSession();
      return render();
    }
    if (!res.ok) {
      setStatus(j.message || "कुछ गड़बड़ हो गई। थोड़ी देर बाद फिर कोशिश करें।");
      return;
    }
    $("answer").textContent = j.text || "";
    setStatus("");
  } catch {
    setStatus("नेटवर्क की दिक्कत है। इंटरनेट चेक करें।");
  } finally {
    $("summarize").disabled = false;
    $("ask").disabled = false;
  }
}

$("summarize").addEventListener("click", () => ask(""));
$("ask").addEventListener("click", () => {
  const q = $("question").value.trim();
  if (!q) {
    setStatus("पहले सवाल लिखें।");
    return;
  }
  ask(q);
});

render();
