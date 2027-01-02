// Sthamly AI web: Google ka account chooser app ke upar khulta hai (Google Identity Services, FedCM).
// Redirect ke bajaay yahin se ID token milta hai, jo Supabase mein session banata hai.
// VITE_GOOGLE_CLIENT_ID khaali ho ya chooser na dikhe to "unavailable" lautta hai, taaki purana redirect raasta chale.

export const GOOGLE_CLIENT_ID: string = (import.meta.env.VITE_GOOGLE_CLIENT_ID ?? "").trim();

export function googleOneTapEnabled(): boolean {
  return GOOGLE_CLIENT_ID !== "";
}

// Script load ka intezaar. Ye samay nikle to Google redirect raasta chalta hai.
export const CHOOSER_TIMEOUT_MS = 4000;

// Chooser khulne ke baad user ke chunaav ka intezaar. Iske baad button wapas chalu ho jaata hai.
export const CHOOSER_WAIT_MS = 90_000;

interface PromptNotification {
  isDisplayed(): boolean;
  isNotDisplayed(): boolean;
  isSkippedMoment(): boolean;
  isDismissedMoment(): boolean;
}

interface GsiIdApi {
  initialize(options: {
    client_id: string;
    nonce?: string;
    callback: (response: { credential?: string }) => void;
    use_fedcm_for_prompt?: boolean;
    auto_select?: boolean;
    cancel_on_tap_outside?: boolean;
  }): void;
  prompt(listener?: (notification: PromptNotification) => void): void;
}

declare global {
  interface Window {
    google?: { accounts?: { id?: GsiIdApi } };
  }
}

const GSI_SRC = "https://accounts.google.com/gsi/client";
let loading: Promise<GsiIdApi> | null = null;

export function loadGsi(): Promise<GsiIdApi> {
  const ready = window.google?.accounts?.id;
  if (ready) return Promise.resolve(ready);
  if (loading === null) {
    loading = new Promise<GsiIdApi>((resolve, reject) => {
      const script = document.createElement("script");
      script.src = GSI_SRC;
      script.async = true;
      script.onload = () => {
        const api = window.google?.accounts?.id;
        if (api) resolve(api);
        else {
          loading = null;
          reject(new Error("gsi_missing"));
        }
      };
      script.onerror = () => {
        loading = null;
        reject(new Error("gsi_load_failed"));
      };
      document.head.appendChild(script);
    });
  }
  return loading;
}

// Raw nonce (Supabase ko jaata hai) aur uska SHA-256 (Google ko jaata hai). Dono ka milna zaroori hai.
export function randomNonce(): string {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return toHex(bytes);
}

export async function sha256Hex(text: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return toHex(new Uint8Array(digest));
}

function toHex(bytes: Uint8Array): string {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

export type GoogleChoice = { credential: string; nonce: string } | "unavailable" | "cancelled";

// Chooser kholta hai. Chuna to ID token, chooser na dikhe to "unavailable", user ne band kiya to "cancelled".
export async function chooseGoogleAccount(): Promise<GoogleChoice> {
  // Script load na ho (ya dheema ho) to turant redirect raasta.
  const api = await withTimeout(loadGsi(), CHOOSER_TIMEOUT_MS).catch(() => null);
  if (api === null) return "unavailable";
  const nonce = randomNonce();
  const hashed = await sha256Hex(nonce);
  return new Promise<GoogleChoice>((resolve) => {
    // Chooser khulne par user ka chunaav wait karte hain (app ke andar; redirect nahi hota).
    // Samay seema: band hone ka event na aaye to button hamesha "loading" par nahi atakna chahiye.
    let waitTimer: ReturnType<typeof setTimeout> | undefined = undefined;
    const done = (value: GoogleChoice): void => {
      if (waitTimer !== undefined) clearTimeout(waitTimer);
      resolve(value);
    };
    waitTimer = setTimeout(() => done("cancelled"), CHOOSER_WAIT_MS);
    api.initialize({
      client_id: GOOGLE_CLIENT_ID,
      nonce: hashed,
      use_fedcm_for_prompt: true,
      auto_select: false,
      cancel_on_tap_outside: true,
      callback: (response) => {
        if (response.credential) done({ credential: response.credential, nonce });
        else done("cancelled");
      },
    });
    api.prompt((notification) => {
      if (notification.isDisplayed()) return;
      if (notification.isNotDisplayed()) done("unavailable");
      else if (notification.isSkippedMoment() || notification.isDismissedMoment()) done("cancelled");
    });
  });
}

// Promise ko samay seema ke saath chalata hai. Samay nikle to reject.
export function withTimeout<T>(p: Promise<T>, ms: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const t = setTimeout(() => reject(new Error("timeout")), ms);
    p.then(
      (v) => {
        clearTimeout(t);
        resolve(v);
      },
      (e: unknown) => {
        clearTimeout(t);
        reject(e);
      },
    );
  });
}
