// Sthamly AI web: Google ka account chooser app ke upar khulta hai (Google Identity Services, FedCM).
// Redirect ke bajaay yahin se ID token milta hai, jo Supabase mein session banata hai.
// VITE_GOOGLE_CLIENT_ID khaali ho ya chooser na dikhe to "unavailable" lautta hai, taaki purana redirect raasta chale.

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
    ux_mode?: "popup" | "redirect";
  }): void;
  prompt(listener?: (notification: PromptNotification) => void): void;
  renderButton(
    parent: HTMLElement,
    options: { type?: string; theme?: string; size?: string; text?: string; shape?: string; width?: number; logo_alignment?: string },
  ): void;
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
  const api = await loadGsi();
  const nonce = randomNonce();
  const hashed = await sha256Hex(nonce);
  return new Promise<GoogleChoice>((resolve) => {
    api.initialize({
      client_id: GOOGLE_CLIENT_ID,
      nonce: hashed,
      use_fedcm_for_prompt: true,
      auto_select: false,
      cancel_on_tap_outside: true,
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

// Google ka button us jagah banata hai. Click par Google ka popup same page par khulta hai (redirect nahi).
// Chuna gaya account ka ID token callback mein aata hai. Ye rejected/failed ho to caller fallback dikhaye.
export async function renderGoogleButton(
  container: HTMLElement,
  onCredential: (token: string, nonce: string) => void,
  width: number,
): Promise<void> {
  const api = await loadGsi();
  const nonce = randomNonce();
  const hashed = await sha256Hex(nonce);
  api.initialize({
    client_id: GOOGLE_CLIENT_ID,
    nonce: hashed,
    ux_mode: "popup",
    callback: (response) => {
      if (response.credential) onCredential(response.credential, nonce);
    },
  });
  api.renderButton(container, {
    type: "standard",
    theme: "filled_white",
    size: "large",
    text: "continue_with",
    shape: "pill",
    width,
  });
}
