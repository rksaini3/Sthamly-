// Sthamly web: GA4 par chhote conversion events. Sirf naam aur ginti jaati hai: sawal, jawab, phone, email kabhi nahi.
// gtag pehle se public/ga.js mein load hota hai. Na ho to kuch nahi hota (try/catch).

type Params = Record<string, string | number | boolean>;

// PWA ya browser: installed app (standalone) mein chal raha hai ya normal browser tab mein.
export function displayMode(): "standalone" | "browser" {
  try {
    return window.matchMedia("(display-mode: standalone)").matches ? "standalone" : "browser";
  } catch {
    return "browser";
  }
}

// Har event ke saath display_mode jaata hai, taaki browser aur installed PWA ka fark GA mein dikhe.
export function track(name: string, params: Params = {}): void {
  try {
    const w = window as unknown as { gtag?: (...args: unknown[]) => void };
    w.gtag?.("event", name, { display_mode: displayMode(), ...params });
  } catch {
    // Analytics ki wajah se app kabhi nahi ruka.
  }
}

// Pehla sawal: ek hi baar per browser.
const FIRST_Q_KEY = "sth_first_question_sent";
export function trackFirstQuestionOnce(): void {
  try {
    if (window.localStorage.getItem(FIRST_Q_KEY)) return;
    window.localStorage.setItem(FIRST_Q_KEY, "1");
    track("first_question");
  } catch {
    // localStorage band ho to chup.
  }
}
