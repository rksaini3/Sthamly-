// Sthamly AI worker: API wallet (alag ₹ balance). Plan ki mahine ki limit khatam hone ke baad har call yahin se katti hai.
// Paise mein sab kuch: ₹0.20 = 20 paise. Top-up ka pack topups.ts mein (apiwallet).

import type { SupabaseClient } from "./supabase";

export const API_CALL_PAISE = 20;

// Wallet mein balance (paise). Row na ho to 0.
export async function walletBalancePaise(db: SupabaseClient, userId: string): Promise<number> {
  const rows = await db.select<{ balance_paise: number }>("api_wallets", `user_id=eq.${userId}&select=balance_paise`);
  return Number(rows[0]?.balance_paise ?? 0);
}

// Top-up ka paisa jodna. ref (Razorpay payment id) dobara aaye to kuch nahi jorta.
export async function creditApiWallet(db: SupabaseClient, userId: string, paise: number, ref: string): Promise<boolean> {
  return db.rpc<boolean>("api_wallet_credit", { p_user: userId, p_paise: paise, p_ref: ref });
}

// Ek call ka kharcha. Balance kam ho to false.
export async function debitApiCall(db: SupabaseClient, userId: string): Promise<boolean> {
  return db.rpc<boolean>("api_wallet_debit", { p_user: userId, p_paise: API_CALL_PAISE });
}
