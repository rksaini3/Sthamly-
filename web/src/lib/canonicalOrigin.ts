// Sthamly AI web: ek hi origin par chalana zaroori hai. Login ka PKCE verifier usi origin ke localStorage mein
// rehta hai jahan login shuru hua. Agar login apex (sthamly.com) par shuru ho aur Google wapas www par aaye,
// to verifier nahi milta, aur user guest bana rehta hai. Isliye apex ko www par bhejte hain.

export const CANONICAL_HOST = "www.sthamly.com";
const APEX_HOST = "sthamly.com";

// Agar href apex host par hai to www wala URL lautata hai (path, query aur hash same). Nahi to null.
export function canonicalRedirectFor(href: string): string | null {
  let url: URL;
  try {
    url = new URL(href);
  } catch {
    return null;
  }
  if (url.hostname !== APEX_HOST) return null;
  url.hostname = CANONICAL_HOST;
  return url.toString();
}
