// Sthamly web: "होम स्क्रीन पर जोड़ें". Browser ka install prompt app load hote hi pakadte hain,
// kyunki wo event chat khulne se pehle aa sakta hai. Install hone par state band ho jaati hai.
interface InstallEvent {
  prompt: () => Promise<{ outcome: "accepted" | "dismissed" }>;
}

let deferred: InstallEvent | null = null;
let installed = false;
const listeners = new Set<() => void>();

function notify(): void {
  listeners.forEach((fn) => fn());
}

export function startInstallCapture(): void {
  if (typeof window === "undefined") return;
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    deferred = e as unknown as InstallEvent;
    notify();
  });
  window.addEventListener("appinstalled", () => {
    installed = true;
    deferred = null;
    notify();
  });
}

export function canPromptInstall(): boolean {
  return deferred !== null && !installed;
}

export function isInstalled(): boolean {
  if (installed) return true;
  return typeof window !== "undefined" && window.matchMedia?.("(display-mode: standalone)").matches === true;
}

export async function promptInstall(): Promise<boolean> {
  if (!deferred) return false;
  const evt = deferred;
  deferred = null;
  notify();
  const result = await evt.prompt();
  return result.outcome === "accepted";
}

export function onInstallChange(fn: () => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}
