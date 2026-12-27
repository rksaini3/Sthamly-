// Sthamly AI web: session, login, signup, Google login, phone OTP aur logout (Blueprint 3.0, section 9 aur 10)
// Email/password, Google aur phone OTP (WhatsApp par) ek hi session mein milte hain.
// Supabase Auth browser mein token sambhalta hai (auto refresh ke saath).
// Worker ko token getAccessToken() se milta hai. Token kabhi console ya log mein nahi jaata.
// Raw Supabase error UI tak nahi jaata, sirf Hindi message jaata hai.

import { track } from "../lib/analytics";
import type { GoTrueClient } from "@supabase/auth-js";
import type { AuthError, Session, User } from "@supabase/supabase-js";
import { hasAuthParamsIn, hasStoredSessionIn } from "./session-hints";
import { OUTBOX_KEY } from "../lib/outbox";
import { PIN_KEY } from "../lib/pins";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
  throw new Error("VITE_SUPABASE_URL aur VITE_SUPABASE_ANON_KEY set karein (web/.env.local mein).");
}

// Session ka lock: browser ka navigator.locks kuch WebView / mobile browsers mein atak jaata hai.
// Lock seedha chalane se getSession kabhi na ruke. Trade-off: do tabs ek saath token refresh karein to dono chalenge.
const SESSION_WAIT_MS = 8_000;

// Auth ka client (@supabase/auth-js) pehli screen ke liye zaroori nahi. Ye sirf tab load hota hai jab:
// (a) browser mein pehle ka session saved ho, (b) URL mein login ka code aaya ho (Google / reset link), ya
// (c) user khud login, signup ya OTP kare. Naye visitor ke pehle load mein ye bundle nahi jaata.
// Options wahi hain jo supabase-js auth ko deta hai: anon key headers, wahi storage key (purane login nahi tootenge).
// Sirf anon key browser mein jaati hai (public). Service role key kabhi nahi.
const SUPABASE_HOST_REF = new URL(SUPABASE_URL).hostname.split(".")[0];
const AUTH_STORAGE_KEY = `sb-${SUPABASE_HOST_REF}-auth-token`;

type AuthEventHandler = (event: string, session: Session | null) => void;
let authPromise: Promise<GoTrueClient> | null = null;
// Client ke events isi handler ko jaate hain (provider mount ho to set hota hai).
let authEventHandler: AuthEventHandler | null = null;

const GOOGLE_POPUP_NAME = "sthamly-google";

function loadAuth(): Promise<GoTrueClient> {
  if (authPromise === null) {
    authPromise = import("@supabase/auth-js").then(({ GoTrueClient: Client }) => {
      const auth = new Client({
        url: `${SUPABASE_URL}/auth/v1`,
        headers: {
          Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
          apikey: SUPABASE_ANON_KEY,
        },
        storageKey: AUTH_STORAGE_KEY,
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
        flowType: "pkce",
        lock: async <R,>(_name: string, _acquireTimeout: number, fn: () => Promise<R>): Promise<R> => fn(),
      });
      auth.onAuthStateChange((event, session) => authEventHandler?.(event, session));
      // Google ka alag popup window hai: login hote hi ye window khud band ho jaati hai.
      if (window.opener && window.name === GOOGLE_POPUP_NAME) {
        auth.onAuthStateChange((event) => {
          if (event === "SIGNED_IN") window.close();
        });
      }
      return auth;
    });
    // Load fail ho to agli koshish naye sire se ho.
    authPromise.catch(() => {
      authPromise = null;
    });
  }
  return authPromise;
}

function savedSessionStorage(): { getItem(key: string): string | null } | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PASSWORD = 8;
const MAX_PASSWORD = 72;
const MAX_NAME = 60;
// Bharatiya mobile: 10 ank, 6 se 9 se shuru.
const INDIA_MOBILE_RE = /^[6-9]\d{9}$/;

export type AuthStatus = "loading" | "signed_in" | "signed_out";

export interface AuthUser {
  id: string;
  email: string | null;
  // Phone ek baar pakka ho gaya (OTP se). Ek baar true ho to dobara nahi maangte.
  phoneVerified: boolean;
}

export interface SignUpResult {
  // true ho to user ko pehle email confirm karna hoga.
  needsConfirmation: boolean;
}

interface AuthContextValue {
  status: AuthStatus;
  user: AuthUser | null;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string, name: string) => Promise<SignUpResult>;
  // Confirmation ka email dobara bhejta hai (jab khata bana ho par email confirm na hua ho).
  resendConfirmation: (email: string) => Promise<void>;
  // Password reset ka link email par bhejta hai, aur reset page par naya password save karta hai.
  sendPasswordReset: (email: string) => Promise<void>;
  updatePassword: (password: string) => Promise<void>;
  // Email par aaye 6 ankon ke code se naya password set karta hai.
  resetPasswordWithCode: (email: string, code: string, password: string) => Promise<void>;
  // Reset link se aaye user ka flag: true ho to app use naya password set karne wale page par hi rakhta hai.
  recovering: boolean;
  // "redirect": browser Google par gaya. "done": session ban gaya. "cancelled": user ne chooser band kiya.
  signInWithGoogle: () => Promise<"redirect" | "done" | "cancelled">;
  // Google popup button se mila ID token: Supabase mein session banata hai.
  signInWithGoogleToken: (token: string, nonce: string) => Promise<void>;
  // Email par 6 ankon ka code bhejta hai (password nahi). Code se verify karne par session ban jaata hai.
  signInWithEmailOtp: (email: string) => Promise<void>;
  verifyEmailOtp: (email: string, token: string) => Promise<void>;
  // Login ke baad phone jodna (ek baar). Code bhejta hai, phir verify karke user se phone pakka karta hai.
  linkPhone: (phone: string) => Promise<string>;
  verifyLinkedPhone: (e164Phone: string, token: string) => Promise<void>;
  // Phone par OTP bhejta hai. Safal hone par normalized +91 wala number lautata hai.
  signInWithPhone: (phone: string) => Promise<string>;
  // OTP check karta hai. Sahi hone par session ban jaata hai.
  verifyPhoneOtp: (e164Phone: string, token: string) => Promise<void>;
  signOut: () => Promise<void>;
  getAccessToken: () => Promise<string | null>;
  // Chrome extension ko login dene ke liye: access aur refresh token ki jodi.
  getSessionTokens: () => Promise<{ access_token: string; refresh_token: string; expires_at: number } | null>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

// Google redirect ke baad wapas kahan: agent ka dost-link ho to wahi (login ke waqt save hua), warna chat.
function googleReturnPath(): string {
  try {
    const saved = window.sessionStorage.getItem("sthamly_return_path");
    if (saved && /^\/agent\/[A-Za-z0-9_-]{20,64}$/.test(saved)) return saved;
  } catch {
    // storage band ho to chat par jaayega
  }
  return "/chat";
}

// Shared device par agle user ko pichhle user ka outbox ya pins na dikhein.
function clearSharedDeviceKeys(): void {
  for (const key of [OUTBOX_KEY, PIN_KEY]) {
    try {
      window.localStorage.removeItem(key);
      window.sessionStorage.removeItem(key);
    } catch {
      // ignore
    }
  }
}

function toUser(user: User | null): AuthUser | null {
  if (!user) return null;
  return { id: user.id, email: user.email ?? null, phoneVerified: user.phone_confirmed_at != null };
}

// Hindi message ke saath Supabase ka code bhi rakhta hai, taaki screen code dekh kar agla kadam (jaise
// "कन्फर्मेशन ईमेल फिर से भेजें") dikha sake.
export class AuthFlowError extends Error {
  readonly code: string;

  constructor(message: string, code: string) {
    super(message);
    this.name = "AuthFlowError";
    this.code = code;
  }
}

// Supabase ka error code dekh kar Hindi message banata hai. Raw message kabhi nahi.
function friendlyError(err: AuthError | null, fallback: string): Error {
  const code = err?.code ?? "";
  if (code === "invalid_credentials") return new AuthFlowError("ईमेल या पासवर्ड गलत है।", code);
  if (code === "email_not_confirmed") {
    return new AuthFlowError("पहले अपना ईमेल कन्फर्म करें।", code);
  }
  if (code === "user_already_exists") return new AuthFlowError("इस ईमेल से खाता पहले से है।", code);
  // Ye number kisi aur khate mein pehle se judaa hai: OTP bhejne ki zaroorat hi nahi.
  if (code === "phone_exists") {
    return new AuthFlowError(
      "यह नंबर पहले से किसी और खाते में जुड़ा है। उसी खाते से लॉग-इन करें, या दूसरा नंबर डालें।",
      code,
    );
  }
  if (code === "otp_expired") {
    return new AuthFlowError("OTP की समय सीमा खत्म हो गई। नया OTP मँगाएँ।", code);
  }
  if (code === "phone_provider_disabled") {
    return new AuthFlowError("फ़ोन से लॉग-इन अभी चालू नहीं है।", code);
  }
  if (code === "email_address_invalid") {
    return new AuthFlowError(
      "इस ईमेल से खाता नहीं बन सकता। सही ईमेल डालें, या फ़ोन (WhatsApp OTP) से लॉग-इन करें।",
      code,
    );
  }
  // Ye 429 bhi hai, isliye generic rate-limit se pehle check hota hai.
  if (code === "over_email_send_rate_limit") {
    return new AuthFlowError(
      "कन्फर्मेशन ईमेल की सीमा पूरी हो गई है। लगभग एक घंटे बाद फिर कोशिश करें, या फ़ोन (WhatsApp OTP) से लॉग-इन करें।",
      code,
    );
  }
  if (
    code === "over_request_rate_limit" ||
    code === "over_sms_send_rate_limit" ||
    err?.status === 429
  ) {
    return new AuthFlowError("बहुत कोशिशें हो गईं। थोड़ी देर बाद कोशिश करें।", code);
  }
  return new AuthFlowError(fallback, code);
}

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

// 10 ank ka mobile ya +91 ke saath number, dono ko +91XXXXXXXXXX banata hai. Galat ho to null.
function toIndiaE164(input: string): string | null {
  const digits = input.replace(/\D/g, "");
  const local = digits.length === 12 && digits.startsWith("91") ? digits.slice(2) : digits;
  return INDIA_MOBILE_RE.test(local) ? `+91${local}` : null;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<AuthStatus>("loading");
  const [user, setUser] = useState<AuthUser | null>(null);
  const [recovering, setRecovering] = useState(false);
  // Code se reset ke dauran recovery event par link wala redirect na ho.
  const suppressRecovery = useRef(false);

  useEffect(() => {
    let active = true;
    // Ek baar bhi session ka faisla ho gaya (listener ya getSession se) to timeout fallback nahi chalta.
    let settled = false;

    const apply = (session: Session | null): void => {
      if (!active) return;
      settled = true;
      setUser(toUser(session?.user ?? null));
      setStatus(session ? "signed_in" : "signed_out");
    };

    // Pehle listener, taaki koi change miss na ho (token refresh, Google redirect, doosre tab se logout).
    authEventHandler = (event, session) => {
      if (!active) return;
      if (event === "SIGNED_IN") {
        const method = session?.user?.app_metadata?.provider ?? "email";
        track("login", { method });
        track("auth_success", { method });
      }
      if (event === "PASSWORD_RECOVERY" && !suppressRecovery.current) setRecovering(true);
      apply(session);
    };

    if (
      hasStoredSessionIn(savedSessionStorage(), AUTH_STORAGE_KEY) ||
      hasAuthParamsIn(window.location.search, window.location.hash)
    ) {
      loadAuth()
        .then((auth) => auth.getSession())
        .then(({ data }) => apply(data.session))
        .catch(() => apply(null));
    } else {
      // Naya visitor: koi session nahi, client load karne ki zaroorat nahi. Guest ki tarah turant khulta hai.
      apply(null);
    }

    // Safety: agar session kuch seconds mein tay na ho, to screen 'loading' par na atke.
    // Guest ki tarah khulta hai. Baad mein listener sahi session aane par status apne aap sudhar jaata hai.
    const timer = setTimeout(() => {
      if (!settled) apply(null);
    }, SESSION_WAIT_MS);

    return () => {
      active = false;
      clearTimeout(timer);
      authEventHandler = null;
    };
  }, []);

  const signIn = useCallback(async (email: string, password: string): Promise<void> => {
    const cleanEmail = normalizeEmail(email);
    if (!EMAIL_RE.test(cleanEmail)) throw new Error("सही ईमेल डालें।");
    if (password.length < MIN_PASSWORD || password.length > MAX_PASSWORD) {
      throw new Error("पासवर्ड सही नहीं है।");
    }

    const { error } = await (await loadAuth()).signInWithPassword({
      email: cleanEmail,
      password,
    });
    if (error) throw friendlyError(error, "लॉग-इन नहीं हो सका। दोबारा कोशिश करें।");
  }, []);

  const signUp = useCallback(
    async (email: string, password: string, name: string): Promise<SignUpResult> => {
      const cleanEmail = normalizeEmail(email);
      const cleanName = name.trim();
      if (!EMAIL_RE.test(cleanEmail)) throw new Error("सही ईमेल डालें।");
      if (password.length < MIN_PASSWORD || password.length > MAX_PASSWORD) {
        throw new Error(`पासवर्ड ${MIN_PASSWORD} से ${MAX_PASSWORD} अक्षर का होना चाहिए।`);
      }
      if (cleanName.length > MAX_NAME) {
        throw new Error(`नाम ${MAX_NAME} अक्षर से ज़्यादा नहीं हो सकता।`);
      }

      const { data, error } = await (await loadAuth()).signUp({
        email: cleanEmail,
        password,
        options: {
          data: cleanName ? { full_name: cleanName } : {},
          emailRedirectTo: `${window.location.origin}/chat`,
        },
      });
      if (error) throw friendlyError(error, "खाता नहीं बन सका। दोबारा कोशिश करें।");

      // Email confirmation on ho to session nahi milta.
      return { needsConfirmation: data.session === null };
    },
    [],
  );

  const sendPasswordReset = useCallback(async (email: string): Promise<void> => {
    const cleanEmail = normalizeEmail(email);
    if (!EMAIL_RE.test(cleanEmail)) throw new Error("सही ईमेल डालें।");

    const { error } = await (await loadAuth()).resetPasswordForEmail(cleanEmail, {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    if (error) {
      throw friendlyError(error, "रीसेट ईमेल नहीं भेजा जा सका। थोड़ी देर बाद फिर कोशिश करें।");
    }
  }, []);

  const updatePassword = useCallback(async (password: string): Promise<void> => {
    if (password.length < 8) throw new Error("पासवर्ड कम से कम 8 अक्षर का हो।");

    const { error } = await (await loadAuth()).updateUser({ password });
    if (error) {
      throw friendlyError(error, "पासवर्ड नहीं बदला जा सका। रीसेट लिंक दोबारा खोलें।");
    }
    setRecovering(false);
  }, []);

  const resetPasswordWithCode = useCallback(
    async (email: string, code: string, password: string): Promise<void> => {
      const cleanEmail = normalizeEmail(email);
      if (!EMAIL_RE.test(cleanEmail)) throw new Error("सही ईमेल डालें।");
      if (!/^\d{6}$/.test(code.trim())) throw new Error("ईमेल में आया 6 अंकों का कोड डालें।");
      if (password.length < 8) throw new Error("पासवर्ड कम से कम 8 अक्षर का हो।");

      suppressRecovery.current = true;
      try {
        const { error: verifyError } = await (await loadAuth()).verifyOtp({
          email: cleanEmail,
          token: code.trim(),
          type: "recovery",
        });
        if (verifyError) {
          throw friendlyError(verifyError, "कोड गलत है या खत्म हो गया है। नया कोड मँगवाएँ।");
        }

        const { error: updateError } = await (await loadAuth()).updateUser({ password });
        if (updateError) {
          throw friendlyError(updateError, "पासवर्ड नहीं बदला जा सका। दोबारा कोशिश करें।");
        }
      } finally {
        suppressRecovery.current = false;
      }
      setRecovering(false);
    },
    [],
  );

  const resendConfirmation = useCallback(async (email: string): Promise<void> => {
    const cleanEmail = normalizeEmail(email);
    if (!EMAIL_RE.test(cleanEmail)) throw new Error("सही ईमेल डालें।");

    const { error } = await (await loadAuth()).resend({
      type: "signup",
      email: cleanEmail,
      options: { emailRedirectTo: `${window.location.origin}/chat` },
    });
    if (error) {
      throw friendlyError(error, "कन्फर्मेशन ईमेल नहीं भेजा जा सका। थोड़ी देर बाद फिर कोशिश करें।");
    }
  }, []);

  // Google se login. Browser Google par jaata hai, wapas aane par Supabase session bana deta hai.
  // Ye page ko redirect karta hai, isliye successful hone par ye function kuch return nahi karta.
  const signInWithGoogleToken = useCallback(async (token: string, nonce: string): Promise<void> => {
    track("auth_start", { method: "google" });
    const { error } = await (await loadAuth()).signInWithIdToken({ provider: "google", token, nonce });
    if (error) {
      track("auth_error", { method: "google", stage: "token" });
      throw friendlyError(error, "Could not sign in with Google. Please try again.");
    }
  }, []);

  // Continue with Google: Google ka login ek chhota popup window mein khulta hai, page par upar.
  // Popup band hone par dekhte hain session bana ya nahi. Popup na khule to same tab mein Google par jaate hain.
  const signInWithGoogle = useCallback(async (): Promise<"redirect" | "done" | "cancelled"> => {
    track("auth_start", { method: "google" });
    // Popup ko click ke turant baad (bina await ke) khol lete hain, warna browser popup block kar deta hai.
    const popup = window.open("about:blank", GOOGLE_POPUP_NAME, "popup,width=480,height=680");
    const auth = await loadAuth();
    const { data, error } = await auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${window.location.origin}${googleReturnPath()}`,
        skipBrowserRedirect: true,
      },
    });
    if (error || !data?.url) {
      popup?.close();
      track("auth_error", { method: "google", stage: "start" });
      throw friendlyError(error, "Google से लॉग-इन नहीं हो सका। दोबारा कोशिश करें।");
    }
    if (!popup) {
      window.location.assign(data.url);
      return "redirect";
    }
    popup.location.href = data.url;
    await new Promise<void>((resolve) => {
      const timer = window.setInterval(() => {
        if (popup.closed) {
          window.clearInterval(timer);
          resolve();
        }
      }, 400);
    });
    const { data: current } = await auth.getSession();
    if (current.session) {
      window.location.assign(googleReturnPath());
      return "done";
    }
    return "cancelled";
  }, []);

  const signInWithEmailOtp = useCallback(async (email: string): Promise<void> => {
    const clean = email.trim();
    track("auth_start", { method: "email" });
    if (!clean.includes("@")) {
      track("auth_error", { method: "email", stage: "start" });
      throw new Error("सही ईमेल पता डालें।");
    }
    const { error } = await (await loadAuth()).signInWithOtp({
      email: clean,
      options: { shouldCreateUser: true },
    });
    if (error) {
      track("auth_error", { method: "email", stage: "start" });
      throw friendlyError(error, "कोड नहीं भेजा जा सका। थोड़ी देर बाद कोशिश करें।");
    }
  }, []);

  const verifyEmailOtp = useCallback(async (email: string, token: string): Promise<void> => {
    const clean = token.replace(/\D/g, "");
    if (clean.length < 4) {
      track("auth_error", { method: "email", stage: "verify" });
      throw new Error("कोड सही नहीं है।");
    }
    const { error } = await (await loadAuth()).verifyOtp({ email: email.trim(), token: clean, type: "email" });
    if (error) {
      track("auth_error", { method: "email", stage: "verify" });
      throw friendlyError(error, "कोड सही नहीं है या समय खत्म हो गया।");
    }
  }, []);

  // Login ke baad phone: Supabase naye number par OTP bhejta hai (phone_change).
  const linkPhone = useCallback(async (phone: string): Promise<string> => {
    const e164 = toIndiaE164(phone);
    if (!e164) throw new Error("सही 10 अंकों का मोबाइल नंबर डालें।");
    const { error } = await (await loadAuth()).updateUser({ phone: e164 });
    if (error) throw friendlyError(error, "OTP नहीं भेजा जा सका। थोड़ी देर बाद कोशिश करें।");
    return e164;
  }, []);

  const verifyLinkedPhone = useCallback(async (e164Phone: string, token: string): Promise<void> => {
    const clean = token.replace(/\D/g, "");
    if (clean.length < 4) throw new Error("OTP सही नहीं है।");
    const { error } = await (await loadAuth()).verifyOtp({ phone: e164Phone, token: clean, type: "phone_change" });
    if (error) throw friendlyError(error, "OTP सही नहीं है या समय खत्म हो गया।");
    // Naya phone session mein aata hai; refresh se phoneVerified turant true dikhta hai.
    await (await loadAuth()).refreshSession();
  }, []);

  // Phone par OTP. Supabase hook ke zariye ye OTP WhatsApp par jaata hai (Worker: /api/auth/sms-hook).
  // Naya number ho to khata apne-aap bante hai, alag signup ki zaroorat nahi.
  const signInWithPhone = useCallback(async (phone: string): Promise<string> => {
    const e164 = toIndiaE164(phone);
    if (!e164) throw new Error("सही 10 अंकों का मोबाइल नंबर डालें।");

    const { error } = await (await loadAuth()).signInWithOtp({ phone: e164 });
    if (error) throw friendlyError(error, "OTP नहीं भेजा जा सका। थोड़ी देर बाद कोशिश करें।");
    return e164;
  }, []);

  const verifyPhoneOtp = useCallback(async (e164Phone: string, token: string): Promise<void> => {
    const clean = token.replace(/\D/g, "");
    if (clean.length < 4) throw new Error("OTP सही नहीं है।");

    const { error } = await (await loadAuth()).verifyOtp({
      phone: e164Phone,
      token: clean,
      type: "sms",
    });
    if (error) throw friendlyError(error, "OTP सही नहीं है या समय खत्म हो गया।");
  }, []);

  // Sirf is device ka session hatata hai. Doosre devices par login rehta hai.
  const signOut = useCallback(async (): Promise<void> => {
    const { error } = await (await loadAuth()).signOut({ scope: "local" });
    setRecovering(false);
    if (error) throw new Error("लॉग-आउट नहीं हो सका। दोबारा कोशिश करें।");
    clearSharedDeviceKeys();
  }, []);

  // Worker ko bhejne ke liye current token. supabase-js zaroorat padne par khud refresh karta hai.
  const getSessionTokens = useCallback(async () => {
    if (!hasStoredSessionIn(savedSessionStorage(), AUTH_STORAGE_KEY)) return null;
    const { data } = await (await loadAuth()).getSession();
    const sess = data.session;
    if (!sess) return null;
    return { access_token: sess.access_token, refresh_token: sess.refresh_token, expires_at: (sess.expires_at ?? 0) * 1000 };
  }, []);

  const getAccessToken = useCallback(async (): Promise<string | null> => {
    if (!hasStoredSessionIn(savedSessionStorage(), AUTH_STORAGE_KEY)) return null;
    const { data } = await (await loadAuth()).getSession();
    return data.session?.access_token ?? null;
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      status,
      user,
      signIn,
      signUp,
      resendConfirmation,
      sendPasswordReset,
      updatePassword,
      resetPasswordWithCode,
      recovering,
      signInWithGoogle,
      signInWithGoogleToken,
      signInWithEmailOtp,
      verifyEmailOtp,
      linkPhone,
      verifyLinkedPhone,
      signInWithPhone,
      verifyPhoneOtp,
      signOut,
      getAccessToken,
      getSessionTokens,
    }),
    [
      status,
      user,
      signIn,
      signUp,
      resendConfirmation,
      sendPasswordReset,
      updatePassword,
      resetPasswordWithCode,
      recovering,
      signInWithGoogle,
      signInWithGoogleToken,
      signInWithEmailOtp,
      verifyEmailOtp,
      linkPhone,
      verifyLinkedPhone,
      signInWithPhone,
      verifyPhoneOtp,
      signOut,
      getAccessToken,
      getSessionTokens,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth sirf AuthProvider ke andar use karein.");
  }
  return ctx;
}