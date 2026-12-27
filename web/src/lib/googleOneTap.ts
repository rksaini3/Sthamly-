// Sthamly AI web: "Continue with Google" par Chrome ka account chooser (FedCM) upar khulta hai, jaise ChatGPT mein.
// Chuna gaya account ka ID token yahin milta hai, jo Supabase mein session banata hai.
// VITE_GOOGLE_CLIENT_ID khaali ho ya chooser na dikhe to "unavailable" lautta hai, taaki redirect raasta chale.

export const GOOGLE_CLIENT_ID: string = (import.meta.env.VITE_GOOGLE_CLIENT_ID ?? "").trim();

export function googleOneTapEnabled(): boolean {
  return GOOGLE_CLIENT_ID !== "";
}

interface PromptNotification {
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

// Click se pehle GSI script aur nonce taiyaar rakhte hain, taaki click par popup bina wait ke khule.
let primed: Promise<{ api: GsiIdApi; nonce: string; hashed: string }> | null = null;

export function primeGoogleChooser(): void {
  if (!googleOneTapEnabled() || primed !== null) return;
  primed = (async () => {
    const api = await loadGsi();
    const nonce = randomNonce();
    const hashed = await sha256Hex(nonce);
    return { api, nonce, hashed };
  })();
  primed.catch(() => {
    primed = null;
  });
}

// Chooser kholta hai. Chuna to ID token, chooser na dikhe to "unavailable", user ne band kiya to "cancelled".
// Click handler se seedha call karein: ready hone par prompt() bina kisi await ke chalta hai.
export async function chooseGoogleAccount(): Promise<GoogleChoice> {
  primeGoogleChooser();
  const { api, nonce, hashed } = await (primed as Promise<{ api: GsiIdApi; nonce: string; hashed: string }>);
  primed = null;
  return new Promise<GoogleChoice>((resolve) => {
    api.initialize({
      client_id: GOOGLE_CLIENT_ID,
      nonce: hashed,
      use_fedcm_for_prompt: true,
      auto_select: false,
      cancel_on_tap_outside: false,
      callback: (response) => {
        if (response.credential) resolve({ credential: response.credential, nonce });
        else resolve("cancelled");
      },
    });
    api.prompt((notification) => {
      if (notification.isNotDisplayed()) resolve("unavailable");
      else if (notification.isSkippedMoment() || notification.isDismissedMoment()) resolve("cancelled");
    });
  });
}
