// Share card ke liye AI design suggestion: sirf template, rang aur ek chhoti line chunta hai।
import { requestJson } from "./client";

export interface ShareStyle {
  template: string;
  palette: string;
  hook: string;
}

export interface ShareStyleResponse {
  style: ShareStyle | null;
}

export function chooseShareStyle(token: string, answer: string): Promise<ShareStyleResponse> {
  return requestJson<ShareStyleResponse>("/api/share-style", {
    token,
    method: "POST",
    body: { answer },
  });
}
