// Sthamly AI web: bhaav khoj ka client. Worker /api/market/price par jaata hai.

import { API_BASE } from "../lib/apiBase";

export interface MarketSource {
  title: string;
  url: string;
}

export type MarketResult =
  | { found: true; text: string; sources: MarketSource[]; searched_on: string }
  | { found: false; message: string };

const FALLBACK = "कुछ गड़बड़ हो गई। कृपया दोबारा कोशिश करें।";

export async function findMarketPrice(token: string, item: string): Promise<MarketResult> {
  let res: Response;
  try {
    res = await fetch(`${API_BASE}/api/market/price`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({ item }),
    });
  } catch {
    throw new Error("नेटवर्क की दिक्कत है। थोड़ी देर बाद कोशिश करें।");
  }

  if (!res.ok) {
    let message = FALLBACK;
    try {
      const data: unknown = await res.json();
      const err = typeof data === "object" && data !== null ? (data as { error?: unknown }).error : undefined;
      const msg = typeof err === "object" && err !== null ? (err as { message?: unknown }).message : undefined;
      if (typeof msg === "string" && msg.length > 0) message = msg;
    } catch {
      // JSON nahi: fallback
    }
    throw new Error(message);
  }
  return (await res.json()) as MarketResult;
}
