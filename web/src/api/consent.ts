// Sthamly AI web: DPDP sahmati (consent). Worker: /api/user/consent.
import { requestJson } from "./client";

export interface ConsentStatus {
  accepted: boolean;
  version: string;
  accepted_at: string | null;
}

export function fetchConsent(token: string): Promise<ConsentStatus> {
  return requestJson<ConsentStatus>("/api/user/consent", { token, method: "GET" });
}

export function acceptConsent(token: string, version: string): Promise<{ accepted: boolean; version: string }> {
  return requestJson("/api/user/consent", { token, method: "POST", body: { version } });
}
