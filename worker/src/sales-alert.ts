// Sthamly AI worker: Enterprise lead aaye to email alert (Resend ke zariye). Fail hone par lead par asar nahi.
// Zaroori: RESEND_API_KEY aur SALES_ALERT_EMAIL. SALES_ALERT_FROM Resend mein verify domain ka pata hona chahiye.

import type { Env } from "./env";

export interface LeadForAlert {
  name: string;
  email: string;
  company: string | null;
  team_size: string | null;
  message: string | null;
}

export function buildAlertText(lead: LeadForAlert): string {
  return [
    `नया Enterprise lead`,
    ``,
    `नाम: ${lead.name}`,
    `ईमेल: ${lead.email}`,
    `कंपनी: ${lead.company ?? "—"}`,
    `टीम का आकार: ${lead.team_size ?? "—"}`,
    ``,
    `संदेश:`,
    lead.message ?? "—",
  ].join("\n");
}

export async function sendSalesAlert(env: Env, lead: LeadForAlert): Promise<boolean> {
  const key = env.RESEND_API_KEY;
  const to = env.SALES_ALERT_EMAIL;
  if (!key || !to) return false;
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: env.SALES_ALERT_FROM ?? "onboarding@resend.dev",
        to: [to],
        subject: `Enterprise lead: ${lead.company ?? lead.name}`,
        text: buildAlertText(lead),
        reply_to: lead.email,
      }),
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) {
      console.error(JSON.stringify({ event: "sales_alert_failed", status: res.status }));
      return false;
    }
    return true;
  } catch {
    console.error(JSON.stringify({ event: "sales_alert_failed", status: 0 }));
    return false;
  }
}
