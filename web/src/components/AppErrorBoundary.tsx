// Sthamly AI web: render ki galti par poori screen khaali na ho. Saaf sandesh aur "saaf karke kholen" button dikhta hai.
// "Saaf karke kholen" sirf is site ka save data, cache aur service worker hata kar reload karta hai.
import { Component, type ErrorInfo, type ReactNode } from "react";

interface Props {
  children: ReactNode;
}

interface State {
  failed: boolean;
  // Galti ka naam (jaise TypeError). Screen par chhote akshar mein dikhta hai, taaki problem bataya ja sake.
  errorName: string;
  // Naya deploy hone par purana tab naye chunk nahi utha pata: ye "chunk" hai, aur reload se theek hota hai.
  chunk: boolean;
}

// Dynamic import (lazy route/component) load na ho to browser ye messages deta hai.
const CHUNK_ERROR_RE = /Failed to fetch dynamically imported module|Importing a module script failed|error loading dynamically imported module|ChunkLoadError/i;
export function isChunkLoadError(error: unknown): boolean {
  const message = error instanceof Error ? error.message : String(error ?? "");
  return CHUNK_ERROR_RE.test(message);
}

// Chunk ki galti par apne-aap reload. 2 minute mein 3 baar tak, phir ruk kar button dikhata hai.
// Pehle "ek baar per tab, hamesha" tha, isliye agle deploy par error seedha dikhta tha.
const RETRY_KEY = "sthamly-chunk-retries";
const RETRY_WINDOW_MS = 2 * 60 * 1000;
const RETRY_MAX = 3;
function autoReloadOnce(): boolean {
  const now = Date.now();
  try {
    const past: number[] = JSON.parse(sessionStorage.getItem(RETRY_KEY) ?? "[]");
    const recent = past.filter((t) => now - t < RETRY_WINDOW_MS);
    if (recent.length >= RETRY_MAX) {
      sessionStorage.setItem(RETRY_KEY, JSON.stringify(recent));
      return false;
    }
    recent.push(now);
    sessionStorage.setItem(RETRY_KEY, JSON.stringify(recent));
  } catch {
    // Storage na mile to ek reload ki koshish phir bhi karo.
  }
  location.reload();
  return true;
}

// Chunk ki galti par sirf purana cache aur service worker hatata hai. Login aur pasand nahi chhedta.
async function clearCacheOnly(): Promise<void> {
  try {
    if ("caches" in window) {
      const names = await caches.keys();
      await Promise.all(names.map((n) => caches.delete(n)));
    }
  } catch {
    // Ignore.
  }
  try {
    if ("serviceWorker" in navigator) {
      const regs = await navigator.serviceWorker.getRegistrations();
      await Promise.all(regs.map((r) => r.unregister()));
    }
  } catch {
    // Ignore.
  }
}

// Is site ka saara saved data: sthamly ki pasand, supabase login (sb-...), cache aur service worker.
export async function clearSiteState(): Promise<void> {
  try {
    const keys: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && (k.startsWith("sthamly") || k.startsWith("sb-"))) keys.push(k);
    }
    keys.forEach((k) => localStorage.removeItem(k));
  } catch {
    // Storage na mile to aage badho.
  }
  try {
    sessionStorage.clear();
  } catch {
    // Ignore.
  }
  try {
    if ("caches" in window) {
      const names = await caches.keys();
      await Promise.all(names.map((n) => caches.delete(n)));
    }
  } catch {
    // Ignore.
  }
  try {
    if ("serviceWorker" in navigator) {
      const regs = await navigator.serviceWorker.getRegistrations();
      await Promise.all(regs.map((r) => r.unregister()));
    }
  } catch {
    // Ignore.
  }
}

export class AppErrorBoundary extends Component<Props, State> {
  override state: State = { failed: false, errorName: "", chunk: false };

  static getDerivedStateFromError(error: unknown): State {
    const name = error instanceof Error ? error.name : "unknown";
    return { failed: true, errorName: name, chunk: isChunkLoadError(error) };
  }

  override componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error(JSON.stringify({ event: "app_render_failed", name: error.name, message: error.message.slice(0, 200), chunk: isChunkLoadError(error), stack: (info.componentStack ?? "").slice(0, 300) }));
    if (isChunkLoadError(error)) autoReloadOnce();
  }

  override render(): ReactNode {
    if (!this.state.failed) return this.props.children;
    const chunk = this.state.chunk;
    return (
      <div style={{ minHeight: "100vh", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 14, padding: 24, textAlign: "center", background: "#f8f7f2", color: "#1d2b25", fontFamily: "sans-serif" }}>
        <h1 style={{ fontSize: 20, margin: 0 }}>Sthamly अभी नहीं खुल पाया</h1>
        <p style={{ margin: 0, maxWidth: 360 }}>
          {chunk
            ? "ऐप का नया वर्शन आया है और पुराना टैब उसे लोड नहीं कर पाया। नीचे दबाकर फिर से खोलें।"
            : "पुराना सेव डेटा इसमें रुकावट डाल रहा होगा। नीचे दबाकर इस साइट का सेव डेटा साफ़ करें, फिर ऐप अपने-आप खुलेगा।"}
        </p>
        <p style={{ margin: 0, fontSize: 12, opacity: 0.6 }}>गड़बड़ी: {this.state.errorName}</p>
        <button
          type="button"
          onClick={() => void (chunk ? clearCacheOnly() : clearSiteState()).then(() => location.reload())}
          style={{ padding: "12px 22px", borderRadius: 999, border: "none", background: "#0f6b57", color: "#fff", fontSize: 16, cursor: "pointer" }}
        >
          साफ़ करके खोलें
        </button>
        <button type="button" onClick={() => location.reload()} style={{ background: "none", border: "none", color: "#0f6b57", fontSize: 14, cursor: "pointer" }}>
          बस फिर से खोलें
        </button>
      </div>
    );
  }
}
