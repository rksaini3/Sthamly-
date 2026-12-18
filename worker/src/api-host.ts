// Sthamly AI worker: API hostname ka pehra. api.sthamly.com par sirf /v1/* aur /health chalte hain; baaki routes 404.
// Ye sirf us hostname par lagta hai. Main domain par koi badlav nahi.

export const API_HOST = "api.sthamly.com";

export function isApiHostPath(pathname: string): boolean {
  return pathname.startsWith("/v1/") || pathname === "/health";
}

// true ho to request ko abhi 404 de dena chahiye.
export function blockedOnApiHost(url: URL): boolean {
  return url.hostname === API_HOST && !isApiHostPath(url.pathname);
}
