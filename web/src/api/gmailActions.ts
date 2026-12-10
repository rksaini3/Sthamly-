// Sthamly web: Gmail draft ki pushti / radd. Worker: /api/apps/actions/{confirm,cancel}.
import { requestJson } from "./client";

export interface ActionResponse {
  ok: boolean;
  message: string;
}

export function confirmGmailAction(token: string, actionId: string): Promise<ActionResponse> {
  return requestJson<ActionResponse>("/api/apps/actions/confirm", {
    token,
    method: "POST",
    body: { action_id: actionId },
  });
}

export function cancelGmailAction(token: string, actionId: string): Promise<ActionResponse> {
  return requestJson<ActionResponse>("/api/apps/actions/cancel", {
    token,
    method: "POST",
    body: { action_id: actionId },
  });
}
