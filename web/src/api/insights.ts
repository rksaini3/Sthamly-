// Sthamly web: "बातचीत का सार" ka API. Worker: POST /api/insights. Kuch save nahi hota।
import { requestJson } from "./client";

export interface Insights {
  title: string;
  summary: string;
  key_points: string[];
  next_steps: string[];
  insights: string[];
}

export function fetchInsights(token: string, conversationId: string): Promise<{ insights: Insights; request_id: string }> {
  return requestJson<{ insights: Insights; request_id: string }>("/api/insights", {
    token,
    method: "POST",
    body: { conversation_id: conversationId },
  });
}

// Plain text mein (copy aur .txt ke liye)।
export function insightsToText(i: Insights): string {
  const block = (h: string, items: string[]) => (items.length ? [``, h, ...items.map((x) => `• ${x}`)] : []);
  return [
    i.title,
    "",
    i.summary,
    ...block("मुख्य बातें", i.key_points),
    ...block("अगले कदम", i.next_steps),
    ...block("सीख", i.insights),
    "",
    "Sthamly से बना",
  ].join("\n");
}
