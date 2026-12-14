// Sthamly AI web: React entry point (Blueprint 3.0, section 10)
// Yahan koi business logic nahi hai. Sirf React ko #root se jodna, styles aur routing ka context dena.
// Routes aur screens App.tsx mein hain. Session ka kaam AuthProvider mein hai.
// Bhasha ka context (LangProvider) sabse upar hai, taaki har screen ek hi bhasha dekhe.
// Production mein service worker register hota hai (PWA install ke liye). Dev mein nahi.

import { startInstallCapture } from "./lib/install";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { AppErrorBoundary } from "./components/AppErrorBoundary";
import { BrowserRouter } from "react-router-dom";
import App from "./App";
import "./styles.css";
import "./styles/access.css";
import "./styles/themes.css";
import "./styles/viewport.css";
// Public SEO pages ka CSS main bundle mein: prerender HTML mein inline hota hai, taaki JS se pehle bhi page styled dikhe.
import "./pages/PolicyPage.css";
import "./pages/HomeLanding.css";
import "./pages/ToolPage.css";
// Chat ka Claude/Anthropic jaisa look. Sabse aakhir mein, taaki component CSS ko override kare.
import "./styles/chat-anthropic.css";
import "./styles/chat-polish.css";
import "./styles/chat-layout.css";
import { applyPrefs, readPrefs } from "./lib/prefs";
import { LangProvider } from "./lib/langContext";
import { canonicalRedirectFor } from "./lib/canonicalOrigin";

// Apex (sthamly.com) par khule to www par bhejo: login ek hi origin par poora ho (verifier wahi rehta hai).
const canonicalNext = canonicalRedirectFor(window.location.href);
if (canonicalNext !== null) {
  window.location.replace(canonicalNext);
}

applyPrefs(readPrefs());

// Mobile browser (Chrome custom tab, neeche ki system patti) mein asli dikhne wali ooonchai CSS variable --app-h mein.
// Isse chat ka neeche wala input box hamesha screen ke andar rehta hai.
function syncAppHeight(): void {
  const vv = window.visualViewport;
  const h = vv ? vv.height : window.innerHeight;
  // Keyboard khulne par browser page ko upar khiskata hai. Visible area ka top bhi saath lein,
  // warna header aur chat screen ke upar wala hissa bahar chala jaata hai.
  const top = vv ? vv.offsetTop : 0;
  document.documentElement.style.setProperty("--app-h", `${Math.round(h)}px`);
  document.documentElement.style.setProperty("--app-top", `${Math.round(top)}px`);
}
syncAppHeight();
window.addEventListener("resize", syncAppHeight);
window.visualViewport?.addEventListener("resize", syncAppHeight);
window.visualViewport?.addEventListener("scroll", syncAppHeight);

// App chal gayi: auto-reload ka nishan hata do, taaki agli baar phir se madad mile.
try {
  sessionStorage.removeItem("sthamly-chunk-reload");
} catch {
  // sessionStorage na ho to chup.
}

const rootElement = document.getElementById("root");

if (!rootElement) {
  // index.html mein #root hona hi chahiye. Na ho to app shuru hi nahi hoga.
  throw new Error("Root element #root nahi mila. index.html check karein.");
}

if (canonicalNext === null) {
  createRoot(rootElement).render(
    <StrictMode>
      <AppErrorBoundary>
        <LangProvider>
          <BrowserRouter>
            <App />
          </BrowserRouter>
        </LangProvider>
      </AppErrorBoundary>
    </StrictMode>,
  );
}

// Service worker: sirf browser support ho to, aur sirf production mein.
// Register fail ho to app pe koi asar nahi (install na ho, bas).
startInstallCapture();

if ("serviceWorker" in navigator && import.meta.env.PROD) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("/sw.js").catch(() => {
      // Silent: install ka option na aaye to bhi chat chalti rahegi.
    });
  });
}
