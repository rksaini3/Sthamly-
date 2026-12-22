// Pages lazy hain, isliye pehli baar button dabane par chunk download hota tha aur kuch der kuch nahi dikhta tha.
// Ab pehla screen dikhne ke baad, khaali samay mein, ye pages peeche se download ho jaate hain. Phir tap par turant khulte hain.
const LOADERS: Array<() => Promise<unknown>> = [
  () => import("../pages/SettingsPage"),
  () => import("../pages/PlansPage"),
  () => import("../pages/AppsPage"),
  () => import("../pages/UsagePage"),
  () => import("../pages/ProjectsPage"),
  () => import("../pages/CreatePage"),
  () => import("../pages/GalleryPage"),
  () => import("../pages/NotebookPage"),
  () => import("../pages/TeamPage"),
  () => import("../pages/AgentSharePage"),
  () => import("../pages/RoomRoute"),
];

let started = false;

// Sirf logged-in user ke liye: guest homepage par chat ke pages download nahi hone chahiye.
function hasSavedLogin(): boolean {
  try {
    const stores = [window.localStorage, window.sessionStorage];
    return stores.some((st) => Object.keys(st).some((k) => k.startsWith("sb-") && k.endsWith("-auth-token")));
  } catch {
    return false;
  }
}

export function preloadPages(): void {
  if (started || typeof window === "undefined") return;
  if (!hasSavedLogin()) return;
  started = true;
  // Dheema internet ya Data Saver par bandwidth na khaayein.
  const conn = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
  if (conn?.saveData || conn?.effectiveType === "slow-2g" || conn?.effectiveType === "2g") return;

  const idle: (cb: () => void) => void =
    "requestIdleCallback" in window
      ? (cb) => (window as unknown as { requestIdleCallback: (f: () => void, o?: { timeout: number }) => void }).requestIdleCallback(cb, { timeout: 4000 })
      : (cb) => window.setTimeout(cb, 1500);

  let i = 0;
  const next = () => {
    const load = LOADERS[i++];
    if (!load) return;
    load().catch(() => {}).finally(() => idle(next));
  };
  // Pehla screen aur input pehle aa jaye, uske baad.
  window.addEventListener("load", () => idle(next), { once: true });
  if (document.readyState === "complete") idle(next);
}
