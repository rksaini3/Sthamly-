// Sthamly AI web: render ki galti par poori screen khaali na ho. Saaf sandesh aur "saaf karke kholen" button dikhta hai.
// "Saaf karke kholen" sirf is site ka save data, cache aur service worker hata kar reload karta hai.
import { Component, type ErrorInfo, type ReactNode } from "react";

interface Props {
  children: ReactNode;
}

interface State {
  failed: boolean;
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
  override state: State = { failed: false };

  static getDerivedStateFromError(): State {
    return { failed: true };
  }

  override componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error(JSON.stringify({ event: "app_render_failed", name: error.name, stack: (info.componentStack ?? "").slice(0, 300) }));
  }

  override render(): ReactNode {
    if (!this.state.failed) return this.props.children;
    return (
      <div style={{ minHeight: "100vh", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 14, padding: 24, textAlign: "center", background: "#f8f7f2", color: "#1d2b25", fontFamily: "sans-serif" }}>
        <h1 style={{ fontSize: 20, margin: 0 }}>Sthamly अभी नहीं खुल पाया</h1>
        <p style={{ margin: 0, maxWidth: 360 }}>पुराना सेव डेटा इसमें रुकावट डाल रहा होगा। नीचे दबाकर इस साइट का सेव डेटा साफ़ करें, फिर ऐप अपने-आप खुलेगा।</p>
        <button
          type="button"
          onClick={() => void clearSiteState().then(() => location.reload())}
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
