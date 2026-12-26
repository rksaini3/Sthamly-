// Sthamly AI web: bina login shared agent ka chunav. Browser mein save rehta hai, taaki tab band hone ke baad bhi rahe.
// Login karne par ChatPage ise hata deta hai.
const KEY = "sthamly_guest_agent";

export interface GuestAgent {
  token: string;
  name: string;
}

export function setGuestAgent(agent: GuestAgent): void {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(agent));
  } catch {
    // storage band ho to chat sirf normal mode mein chalegi
  }
}

export function readGuestAgent(): GuestAgent | null {
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return null;
    const value = JSON.parse(raw) as Partial<GuestAgent> | null;
    if (value && typeof value.token === "string" && typeof value.name === "string") {
      return { token: value.token, name: value.name };
    }
  } catch {
    // kharab data: nahi hai maan lo
  }
  return null;
}

export function clearGuestAgent(): void {
  try {
    window.localStorage.removeItem(KEY);
  } catch {
    // ignore
  }
}
