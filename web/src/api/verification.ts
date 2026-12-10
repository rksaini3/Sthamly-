// Sthamly AI web: expert verification (₹49) ka API. Worker: /api/verification/...
// Paise server par tay hote hain; web sirf rupaye dikhata hai.

import { API_BASE } from "../lib/apiBase";
import { requestJson } from "./client";

export type ExpertCategory = "legal" | "finance" | "education" | "business";
export type TicketStatus = "awaiting_payment" | "pending" | "answered" | "refunded" | "cancelled";

export interface ExpertCard {
  id: string;
  name: string;
  category: ExpertCategory;
  experience_years: number;
  bio: string;
  rating: number | null;
  rating_count: number;
}

export interface VerificationTicket {
  id: string;
  question: string;
  ai_answer: string;
  status: TicketStatus;
  verdict: "correct" | "corrected" | null;
  expert_note: string | null;
  deadline_at: string;
  answered_at: string | null;
  user_rating: number | null;
  created_at: string;
  expert: { name: string; rating: number | null } | null;
}

export interface TicketOrder {
  ticket_id: string;
  order_id: string;
  key_id: string;
  amount: number;
  currency: string;
}

// Experts ki list bina login ke (public). Worker mein bhi yahi rasta khula hai.
export async function listExperts(category: ExpertCategory | null): Promise<{ experts: ExpertCard[] }> {
  const q = category ? `?category=${category}` : "";
  const res = await fetch(`${API_BASE}/api/verification/experts${q}`);
  if (!res.ok) throw new Error("experts_unavailable");
  return (await res.json()) as { experts: ExpertCard[] };
}

export function createTicket(
  token: string,
  body: { expert_id: string; question: string; ai_answer: string },
): Promise<TicketOrder> {
  return requestJson<TicketOrder>("/api/verification/tickets", { token, method: "POST", body });
}

export function myTickets(token: string): Promise<{ tickets: VerificationTicket[] }> {
  return requestJson<{ tickets: VerificationTicket[] }>("/api/verification/tickets/mine", { token, method: "GET" });
}

export function rateTicket(token: string, ticketId: string, rating: number): Promise<{ ok: boolean }> {
  return requestJson<{ ok: boolean }>(`/api/verification/tickets/${ticketId}/rate`, {
    token,
    method: "POST",
    body: { rating },
  });
}

// ---- Expert (partner) ----

export interface ExpertProfile {
  id: string;
  name: string;
  category: ExpertCategory;
  experience_years: number;
  bio: string;
  upi_id: string;
  is_approved: boolean;
  is_active: boolean;
  rating: number | null;
  rating_count: number;
}

export interface ExpertInboxItem {
  id: string;
  question: string;
  ai_answer: string;
  deadline_at: string;
  created_at: string;
}

export interface ExpertMe {
  expert: ExpertProfile | null;
  balance_paise: number;
  inbox: ExpertInboxItem[];
  payouts: { id: string; amount_paise: number; status: string; requested_at: string }[];
}

export function registerExpert(
  token: string,
  body: { name: string; category: ExpertCategory; experience_years: number; bio: string; upi_id: string },
): Promise<{ ok: boolean }> {
  return requestJson<{ ok: boolean }>("/api/verification/expert/register", { token, method: "POST", body });
}

export function expertMe(token: string): Promise<ExpertMe> {
  return requestJson<ExpertMe>("/api/verification/expert/me", { token, method: "GET" });
}

export function respondToTicket(
  token: string,
  ticketId: string,
  body: { verdict: "correct" | "corrected"; note?: string },
): Promise<{ ok: boolean }> {
  return requestJson<{ ok: boolean }>(`/api/verification/expert/tickets/${ticketId}/respond`, {
    token,
    method: "POST",
    body,
  });
}

export function requestPayout(token: string): Promise<{ ok: boolean; amount_paise: number }> {
  return requestJson<{ ok: boolean; amount_paise: number }>("/api/verification/expert/payout", {
    token,
    method: "POST",
    body: {},
  });
}

// Chat ki category -> expert ki category. Jo match na ho, woh null (sab experts dikhenge).
export function expertCategoryFor(homeCategory: string): ExpertCategory | null {
  switch (homeCategory) {
    case "legal":
      return "legal";
    case "financial":
      return "finance";
    case "study":
      return "education";
    case "seller":
    case "shop":
      return "business";
    default:
      return null;
  }
}

export const CATEGORY_LABEL: Record<ExpertCategory, string> = {
  legal: "वकील (Legal)",
  finance: "CA / Finance",
  education: "Mentor / Education",
  business: "Business Consultant",
};

export function paiseToRupees(paise: number): string {
  return `₹${Math.floor(paise / 100).toLocaleString("en-IN")}`;
}
