// Sthamly AI web: feature flags ka client. Worker /api/features se milta hai.
// Jab tak jawab na aaye, ya login na ho, ya galti ho: feature BAND maana jaata hai. Adhoora feature kabhi nahi dikhta.
// Ek session mein 60 second tak jawab yaad rehta hai, phir dobara poochha jaata hai.
// Galti hone par browser console mein 'features_' se shuru hone wali warning aati hai.

import { useEffect, useState } from "react";
import { useAuth } from "../auth/AuthProvider";

export type FeatureName = "gallery" | "qr_scanner" | "qr_refer" | "notebook" | "schedule";
export type FeatureState = "loading" | "on" | "off";

const API_BASE = (import.meta.env.VITE_API_BASE ?? "").replace(/\/+$/, "");
const CACHE_MS = 60_000;

let shared: { userId: string; at: number; map: Record<string, boolean> } | null = null;

async function fetchFeatures(token: string): Promise<Record<string, boolean>> {
  const res = await fetch(`${API_BASE}/api/features`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  if (!res.ok) {
    console.warn("features_http_error", res.status, `${API_BASE}/api/features`);
    throw new Error("features_unavailable");
  }
  const body = (await res.json()) as { features?: Record<string, boolean> };
  return body.features ?? {};
}

export function useFeatureState(name: FeatureName): FeatureState {
  const { status, user, getAccessToken } = useAuth();
  const userId = user?.id ?? "";
  const [state, setState] = useState<FeatureState>("loading");

  useEffect(() => {
    let cancelled = false;

    async function run(): Promise<void> {
      if (status === "loading") return;
      if (status !== "signed_in" || userId === "") {
        setState("off");
        return;
      }

      const fresh =
        shared !== null && shared.userId === userId && Date.now() - shared.at < CACHE_MS;
      if (fresh && shared) {
        setState(shared.map[name] ? "on" : "off");
        return;
      }

      try {
        const token = await getAccessToken();
        if (!token) {
          console.warn("features_no_token");
          setState("off");
          return;
        }
        const map = await fetchFeatures(token);
        shared = { userId, at: Date.now(), map };
        if (!cancelled) setState(map[name] ? "on" : "off");
      } catch (err) {
        console.warn("features_failed", err instanceof Error ? err.message : err);
        if (!cancelled) setState("off");
      }
    }

    void run();
    return () => {
      cancelled = true;
    };
  }, [status, userId, name, getAccessToken]);

  return state;
}

export function useFeatureOn(name: FeatureName): boolean {
  return useFeatureState(name) === "on";
}