// Sthamly AI worker: feature flags. Har feature ek switch ke peeche, default BAND.
// Flag chalta hai tab: enabled = true, aur user ya to allow list mein ho, ya uska bucket percent se kam ho.
// Rollback: DB mein enabled = false karna = sab ke liye turant band. Redeploy nahi.
// Cache: ek isolate mein 60 second. Yani DB badalne ke baad naya asar 1 minute mein dikhega.
// Galti hone par band rehta hai, lekin log mein 'features_load_failed' likha jaata hai.

import type { SupabaseClient } from "./supabase";

export const FEATURE_NAMES = ["gallery", "qr_scanner", "qr_refer", "notebook", "schedule", "voice"] as const;
export type FeatureName = (typeof FEATURE_NAMES)[number];
export type FeatureMap = Record<FeatureName, boolean>;

interface FlagRow {
  name: string;
  enabled: boolean;
  percent: number;
  allow_user_ids: string[] | null;
}

const CACHE_MS = 60_000;
let cache: { at: number; rows: FlagRow[] } | null = null;

async function loadRows(db: SupabaseClient): Promise<FlagRow[]> {
  const now = Date.now();
  if (cache !== null && now - cache.at < CACHE_MS) return cache.rows;
  const rows = await db.select<FlagRow>("feature_flags", "select=name,enabled,percent,allow_user_ids");
  cache = { at: now, rows };
  return rows;
}

// Ek user + ek feature ke liye 0 se 99 tak ek number. Wahi user hamesha wahi number paata hai (FNV-1a).
export function bucketFor(userId: string, feature: string): number {
  let h = 0x811c9dc5;
  const s = `${feature}:${userId}`;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h % 100;
}

// Guest ke liye sab band. Flag table na padh paayein to bhi sab band (surakshit default).
export async function featuresFor(db: SupabaseClient, userId: string | null): Promise<FeatureMap> {
  const out = Object.fromEntries(FEATURE_NAMES.map((n) => [n, false])) as FeatureMap;
  if (userId === null) return out;

  let rows: FlagRow[];
  try {
    rows = await loadRows(db);
  } catch (err) {
    console.error(
      JSON.stringify({
        event: "features_load_failed",
        error_name: err instanceof Error ? err.name : "unknown",
      }),
    );
    return out;
  }

  for (const row of rows) {
    if (!(FEATURE_NAMES as readonly string[]).includes(row.name)) continue;
    if (!row.enabled) continue;
    const name = row.name as FeatureName;
    const allowed = (row.allow_user_ids ?? []).includes(userId);
    out[name] = allowed || bucketFor(userId, name) < row.percent;
  }
  return out;
}