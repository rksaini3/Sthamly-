// Sthamly AI web: bina login shared agent ka token. Sirf browser ke session mein rehta hai.
const KEY = "sthamly_guest_agent";

export function setGuestAgentToken(token: string): void {
  try {
    window.sessionStorage.setItem(KEY, token);
  } catch {
    // storage band ho to chat sirf normal mode mein chalegi
  }
}

export function readGuestAgentToken(): string | null {
  try {
    return window.sessionStorage.getItem(KEY);
  } catch {
    return null;
  }
}
