// Sthamly web: user ke apne custom tools (worker: /api/custom-tools). Login zaroori.
import { requestJson } from "./client";

export interface CustomToolField {
  label: string;
}

export interface CustomTool {
  id: string;
  name: string;
  fields: CustomToolField[];
  rule: string;
  created_at: string;
}

export function listCustomTools(token: string): Promise<{ tools: CustomTool[] }> {
  return requestJson<{ tools: CustomTool[] }>("/api/custom-tools", { token, method: "GET" });
}

export function createCustomTool(
  token: string,
  body: { name: string; fields: CustomToolField[]; rule: string },
): Promise<{ tool: CustomTool }> {
  return requestJson<{ tool: CustomTool }>("/api/custom-tools", { token, method: "POST", body });
}

export function deleteCustomTool(token: string, id: string): Promise<{ ok: boolean }> {
  return requestJson<{ ok: boolean }>(`/api/custom-tools/${encodeURIComponent(id)}`, { token, method: "DELETE" });
}

export function runCustomTool(token: string, id: string, inputs: string[]): Promise<{ output: string }> {
  return requestJson<{ output: string }>(`/api/custom-tools/${encodeURIComponent(id)}/run`, {
    token,
    method: "POST",
    body: { inputs },
  });
}
