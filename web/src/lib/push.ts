// Sthamly AI web: browser push ki subscription. Worker /api/push par save hoti hai.
import { API_BASE } from "./apiBase";

export function pushSupported(): boolean {
  return typeof window !== "undefined" && "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
}

function keyToBuffer(base64url: string): ArrayBuffer {
  const pad = "=".repeat((4 - (base64url.length % 4)) % 4);
  const raw = atob(base64url.replace(/-/g, "+").replace(/_/g, "/") + pad);
  const out = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out.buffer as ArrayBuffer;
}

// "on" = subscription save ho gayi, "denied" = उपयोगकर्ता ने मना किया, "unsupported" = browser support नहीं करता।
export async function enablePush(token: string): Promise<"on" | "denied" | "unsupported"> {
  if (!pushSupported()) return "unsupported";
  const permission = await Notification.requestPermission();
  if (permission !== "granted") return "denied";

  const cfg = await fetch(`${API_BASE}/api/push/config`);
  if (!cfg.ok) throw new Error("push_config");
  const { publicKey } = (await cfg.json()) as { publicKey: string };

  const reg = await navigator.serviceWorker.ready;
  const sub =
    (await reg.pushManager.getSubscription()) ??
    (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyToBuffer(publicKey) }));

  const res = await fetch(`${API_BASE}/api/push/subscribe`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify(sub.toJSON()),
  });
  if (!res.ok) throw new Error("push_subscribe");
  return "on";
}
