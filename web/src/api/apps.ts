// Composio apps ki picker aur connect ke liye API. Worker ke /api/apps routes se match karta hai।
import { requestJson } from "./client";

export interface AppItem {
  slug: string;
  name: string;
  logo: string | null;
  categories: string[];
  featured: boolean;
  composioManaged: boolean;
}

export interface AppsResponse {
  items: AppItem[];
  nextCursor: string | null;
  configured: boolean;
}

export interface ListAppsInput {
  token: string;
  role: string;
  search: string;
  cursor?: string | null;
  signal?: AbortSignal;
}

export function listApps(input: ListAppsInput): Promise<AppsResponse> {
  const qs = new URLSearchParams({ role: input.role, limit: "20" });
  if (input.search.trim()) qs.set("search", input.search.trim());
  if (input.cursor) qs.set("cursor", input.cursor);
  return requestJson<AppsResponse>(`/api/apps?${qs.toString()}`, {
    token: input.token,
    method: "GET",
    signal: input.signal,
  });
}

export interface ConnectResponse {
  ok: boolean;
  connect_url?: string;
  message?: string;
  setup_url?: string | null;
}

export function connectApp(token: string, slug: string): Promise<ConnectResponse> {
  return requestJson<ConnectResponse>("/api/apps/connect", { token, method: "POST", body: { slug } });
}

export interface ConnectedAppsResponse {
  toolkits: string[];
  configured: boolean;
}

export interface DisconnectResponse {
  ok: boolean;
  removed: number;
}

// App ka connection hatana (ChatGPT ki tarah "Uninstall"). Us app ke sabhi connected accounts hat jaate hain।
export function disconnectApp(token: string, slug: string): Promise<DisconnectResponse> {
  return requestJson<DisconnectResponse>("/api/apps/disconnect", { token, method: "POST", body: { slug } });
}

// Login user ke ACTIVE connected apps (toolkit slugs).
export function listConnectedApps(token: string, signal?: AbortSignal): Promise<ConnectedAppsResponse> {
  return requestJson<ConnectedAppsResponse>("/api/apps/connected", { token, method: "GET", signal });
}
