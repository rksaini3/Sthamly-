// Sthamly AI web: /chat se pehle check karta hai ki login user ka onboarding (role aur bhasha) ho chuka hai.
// Guest ke liye kuch nahi badalta. Server ki pasand is browser mein lagti hai, phir chat khulta hai.

import { BootScreen } from "./BootScreen";
import { useEffect, useState, type ReactNode } from "react";
import { Navigate } from "react-router-dom";
import { getProfile } from "../api/client";
import { useAuth } from "../auth/AuthProvider";
import { mergeServerChoices, needsOnboarding, hasStoredLangChoice } from "../lib/onboarding";
import { readPrefs, writePrefs } from "../lib/prefs";
import { useLang } from "../lib/langContext";

type GateState = "checking" | "ok" | "onboard";

// Ek hi token ke liye ek baar check kafi hai. Token badlega to dobara check hoga.
let verified: { token: string; state: "ok" } | null = null;

export function OnboardingGate({ children }: { children: ReactNode }) {
  const { getSessionTokens } = useAuth();
  const { setChoice } = useLang();
  const [state, setState] = useState<GateState>("checking");

  useEffect(() => {
    let cancelled = false;

    async function check(): Promise<void> {
      let tokens: Awaited<ReturnType<typeof getSessionTokens>> = null;
      try {
        tokens = await getSessionTokens();
      } catch {
        tokens = null;
      }
      if (cancelled) return;

      // Guest: koi check nahi.
      if (!tokens) {
        setState("ok");
        return;
      }
      if (verified && verified.token === tokens.access_token) {
        setState("ok");
        return;
      }

      try {
        const { profile } = await getProfile(tokens.access_token);
        if (cancelled) return;
        if (needsOnboarding(profile)) {
          setState("onboard");
          return;
        }
        const merged = mergeServerChoices(profile, { prefs: readPrefs(), hasLangChoice: hasStoredLangChoice() });
        if (merged.prefs) writePrefs(merged.prefs);
        if (merged.lang) setChoice(merged.lang);
        verified = { token: tokens.access_token, state: "ok" };
        setState("ok");
      } catch {
        // Network ya server ki dikkat par chat ko rokte nahi: onboarding baad mein phir check hoga.
        if (!cancelled) setState("ok");
      }
    }

    void check();
    return () => {
      cancelled = true;
    };
  }, [getSessionTokens, setChoice]);

  if (state === "checking") {
    return <BootScreen />;
  }
  if (state === "onboard") {
    return <Navigate to="/onboarding" replace />;
  }
  return <>{children}</>;
}
