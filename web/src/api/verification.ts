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
  body: { expert_id: string; question: string; ai_answer: string; consent: boolean },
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

export interface ExpertStats {
  answered_total: number;
  answered_today: number;
  earned_total_paise: number;
}

export interface ExpertMe {
  expert: ExpertProfile | null;
  stats?: ExpertStats;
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

// ---------- Certificate (private; sirf admin dekhta hai) ----------

export const CERT_MAX_BYTES = 5 * 1024 * 1024;
const CERT_TYPES: readonly string[] = ["image/jpeg", "image/png", "application/pdf"];

async function errorText(res: Response): Promise<string> {
  try {
    const j = (await res.json()) as { message?: unknown; error?: unknown };
    if (typeof j.message === "string") return j.message;
    if (typeof j.error === "string") return j.error;
  } catch {
    // JSON nahi tha: neeche ka generic message dikhega
  }
  return "कुछ गड़बड़ हो गई।";
}

export async function uploadCertificate(token: string, file: File): Promise<void> {
  if (!CERT_TYPES.includes(file.type)) throw new Error("सिर्फ़ JPG, PNG या PDF।");
  if (file.size === 0 || file.size > CERT_MAX_BYTES) throw new Error("फ़ाइल 5 MB से छोटी होनी चाहिए।");
  const res = await fetch(`${API_BASE}/api/verification/expert/certificate`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": file.type },
    body: file,
  });
  if (!res.ok) throw new Error(await errorText(res));
}

// ---------- Admin ----------

export interface AdminExpert {
  id: string;
  name: string;
  category: ExpertCategory;
  experience_years: number;
  bio: string;
  upi_id: string;
  certificate_path: string | null;
  created_at: string;
}

export interface AdminPayout {
  id: string;
  expert_id: string;
  amount_paise: number;
  upi_id: string;
  status: string;
  created_at: string;
  experts?: { name: string } | null;
}

export function adminPendingExperts(token: string): Promise<{ experts: AdminExpert[] }> {
  return requestJson<{ experts: AdminExpert[] }>("/api/verification/admin/experts", { token, method: "GET" });
}

export function adminPayouts(token: string): Promise<{ payouts: AdminPayout[] }> {
  return requestJson<{ payouts: AdminPayout[] }>("/api/verification/admin/payouts", { token, method: "GET" });
}

export function adminCertificateUrl(token: string, expertId: string): Promise<{ url: string; expires_in: number }> {
  return requestJson<{ url: string; expires_in: number }>(`/api/verification/admin/experts/${expertId}/certificate`, {
    token,
    method: "GET",
  });
}

export function adminApproveExpert(token: string, expertId: string): Promise<{ ok: boolean }> {
  return requestJson<{ ok: boolean }>(`/api/verification/admin/experts/${expertId}/approve`, { token, method: "POST" });
}

export function adminPayoutAction(token: string, payoutId: string, action: "paid" | "reject"): Promise<{ ok: boolean }> {
  return requestJson<{ ok: boolean }>(`/api/verification/admin/payouts/${payoutId}/${action}`, { token, method: "POST" });
}
