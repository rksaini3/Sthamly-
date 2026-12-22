// Sthamly AI web: routes (Blueprint 4.0, UI spec ke hisaab se)
// Public: /chat (guest bhi chat kar sakta hai), /create (guest ko login card dikhta hai), /login.
// Login zaroori: /usage, /settings. Ye login gate sirf UI ke liye hai (asli security Worker aur RLS mein hai).
// Guest flow: chat aur create pehle khule rehte hain. Limit ya login card screen par hi dikhta hai, redirect nahi.

import { lazy, Suspense } from "react";
import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import { AuthProvider, useAuth } from "./auth/AuthProvider";
const ChatPage = lazy(() => import("./pages/ChatPage").then((m) => ({ default: m.ChatPage })));
import { SitelinkPage, WORK_EN, STUDIO_EN } from "./pages/SitelinkPage";
import { ABOUT_EN, BUSINESS_EN, CREATE_AGENT_EN, EXPLORE_AGENTS_EN, HOW_IT_WORKS_EN, PRICING_EN } from "./pages/marketingContent";
import { ExtensionAuthPage } from "./pages/ExtensionAuthPage";

// Home (chat) ke alawa sab pages lazy load hote hain, taaki pehla download halka rahe
// aur chat ka input box jaldi dikhe.
const LoginPage = lazy(() => import("./pages/LoginPage").then((m) => ({ default: m.LoginPage })));
const CustomToolPage = lazy(() => import("./pages/CustomToolPage").then((m) => ({ default: m.CustomToolPage })));
const CreatePage = lazy(() => import("./pages/CreatePage").then((m) => ({ default: m.CreatePage })));
const SharePage = lazy(() => import("./pages/SharePage").then((m) => ({ default: m.SharePage })));
const SchedulePage = lazy(() => import("./pages/SchedulePage").then((m) => ({ default: m.SchedulePage })));
const PartnerPage = lazy(() => import("./pages/PartnerPage").then((m) => ({ default: m.PartnerPage })));
const AdminVerificationPage = lazy(() => import("./pages/AdminVerificationPage").then((m) => ({ default: m.AdminVerificationPage })));
const AdminAppReviewsPage = lazy(() => import("./pages/AdminAppReviewsPage").then((m) => ({ default: m.AdminAppReviewsPage })));
const AppsPage = lazy(() => import("./pages/AppsPage").then((m) => ({ default: m.AppsPage })));
const PlansPage = lazy(() => import("./pages/PlansPage").then((m) => ({ default: m.PlansPage })));
const TeamPage = lazy(() => import("./pages/TeamPage").then((m) => ({ default: m.TeamPage })));
const JoinPage = lazy(() => import("./pages/JoinPage").then((m) => ({ default: m.JoinPage })));
const RoomRoute = lazy(() => import("./pages/RoomRoute").then((m) => ({ default: m.RoomRoute })));
const AgentSharePage = lazy(() => import("./pages/AgentSharePage").then((m) => ({ default: m.AgentSharePage })));
const ContactSalesPage = lazy(() => import("./pages/ContactSalesPage").then((m) => ({ default: m.ContactSalesPage })));
const UsagePage = lazy(() => import("./pages/UsagePage").then((m) => ({ default: m.UsagePage })));
const ProjectsPage = lazy(() => import("./pages/ProjectsPage").then((m) => ({ default: m.ProjectsPage })));
const SettingsPage = lazy(() => import("./pages/SettingsPage").then((m) => ({ default: m.SettingsPage })));
const QrPage = lazy(() => import("./pages/QrPage").then((m) => ({ default: m.QrPage })));
const GalleryPage = lazy(() => import("./pages/GalleryPage").then((m) => ({ default: m.GalleryPage })));
const NotebookPage = lazy(() => import("./pages/NotebookPage").then((m) => ({ default: m.NotebookPage })));
const ResetPasswordPage = lazy(() => import("./pages/ResetPasswordPage").then((m) => ({ default: m.ResetPasswordPage })));
// Public SEO pages (build par prerender hote hain, src/prerender.tsx unhe seedha import karta hai).
const PolicyPage = lazy(() => import("./pages/PolicyPage").then((m) => ({ default: m.PolicyPage })));
const FaqPage = lazy(() => import("./pages/FaqPage").then((m) => ({ default: m.FaqPage })));
const ApiDocsPage = lazy(() => import("./pages/ApiDocsPage").then((m) => ({ default: m.ApiDocsPage })));
const ToolPage = lazy(() => import("./pages/ToolPage").then((m) => ({ default: m.ToolPage })));
import { HomeLanding } from "./pages/HomeLanding";
const NotFoundPage = lazy(() => import("./pages/NotFoundPage").then((m) => ({ default: m.NotFoundPage })));
import { useFeatureState, type FeatureName } from "./lib/features";
import { PageMeta } from "./components/PageMeta";
import { OnboardingGate } from "./components/OnboardingGate";
import { OnboardingPage } from "./pages/OnboardingPage";
import { BootScreen } from "./components/BootScreen";
import { ConsentGate } from "./components/ConsentGate";
import "./components/ConsentGate.css";

// Login zaroori routes ke liye. Session load hone tak kuch nahi dikhata.
function RequireAuth({ children }: { children: React.ReactNode }) {
  const { status } = useAuth();

  if (status === "loading") {
    return <BootScreen />;
  }
  if (status === "signed_out") {
    // Dost ka agent/room link: login ke baad wapas isi link par aane ke liye path yaad rakhte hain (sirf /agent/ aur /room/).
    try {
      if (/^\/(agent|room)\//.test(window.location.pathname)) sessionStorage.setItem(RETURN_KEY, window.location.pathname);
    } catch {
      // storage band ho to bas chat par jaayega
    }
    return <Navigate to="/login" replace />;
  }
  return <>{children}</>;
}

const RETURN_KEY = "sthamly_return_path";

// Login ke baad kahan jaana hai: agent ya room ka link ho to wahi, warna chat.
function afterLoginPath(): string {
  try {
    const saved = sessionStorage.getItem(RETURN_KEY);
    if (saved) {
      sessionStorage.removeItem(RETURN_KEY);
      if (/^\/(agent|room)\/[A-Za-z0-9_-]{20,64}$/.test(saved)) return saved;
    }
  } catch {
    // ignore
  }
  return "/chat";
}

// Login ho chuka ho to /login par bhi seedha chat par bhejta hai.
function RedirectIfSignedIn({ children }: { children: React.ReactNode }) {
  const { status } = useAuth();

  if (status === "loading") {
    return <BootScreen />;
  }
  if (status === "signed_in") {
    return <Navigate to={afterLoginPath()} replace />;
  }
  return <>{children}</>;
}

// "/" : login user seedha chat par. Guest ko homepage dikhta hai (jahan se chat shuru hoti hai).
function HomeGate() {
  const { status } = useAuth();

  // Loading ke dauran bhi homepage dikhao (prerendered HTML ki jagah loading text nahi).
  if (status === "loading") {
    return <HomeLanding />;
  }
  if (status === "signed_in") {
    return <Navigate to="/chat" replace />;
  }
  return <HomeLanding />;
}

// "/en" : English homepage. Login user seedha chat par, jaise "/".
function HomeGateEn() {
  const { status } = useAuth();

  if (status === "loading") {
    return <HomeLanding lang="en" />;
  }
  if (status === "signed_in") {
    return <Navigate to="/chat" replace />;
  }
  return <HomeLanding lang="en" />;
}

// Feature band hai to seedha chat par. Chalu hai to bachcha page dikhta hai. Jaankari aane tak loading.
function FeatureGate({ name, children }: { name: FeatureName; children: React.ReactNode }) {
  const state = useFeatureState(name);

  if (state === "loading") {
    return <BootScreen />;
  }
  if (state === "off") {
    return <Navigate to="/chat" replace />;
  }
  return <>{children}</>;
}

// Reset link khulne par (kisi bhi page par) user ko seedha naya password wale page par le jaata hai.
function RecoveryGate() {
  const { recovering } = useAuth();
  const { pathname } = useLocation();

  if (recovering && pathname !== "/reset-password") {
    return <Navigate to="/reset-password" replace />;
  }
  return null;
}

function AppRoutes() {
  return (
    <>
    <PageMeta />
    <RecoveryGate />
    <Suspense fallback={<BootScreen />}>
    <ConsentGate>
    <Routes>
      <Route
        path="/login"
        element={
          <RedirectIfSignedIn>
            <LoginPage />
          </RedirectIfSignedIn>
        }
      />

      {/* Chat sabke liye khula hai: guest bhi. Login card ChatPage ke andar dikhta hai. */}
      <Route path="/chat" element={<OnboardingGate><ChatPage /></OnboardingGate>} />
      <Route path="/chat/:conversationId" element={<OnboardingGate><ChatPage /></OnboardingGate>} />
      <Route path="/custom-tool/:id" element={<RequireAuth><CustomToolPage /></RequireAuth>} />
      <Route path="/onboarding" element={<RequireAuth><OnboardingPage /></RequireAuth>} />

      {/* Creation sabke liye khula hai. Guest ko CreatePage ke andar login card dikhta hai. */}
      <Route path="/create" element={<CreatePage />} />

      {/* Plan aur top-up: sabke liye khula. Kharidne ke liye login PlansPage mein poochha jaata hai. */}
      <Route path="/plans" element={<PlansPage />} />
      <Route path="/team" element={<RequireAuth><TeamPage /></RequireAuth>} />
      <Route path="/join" element={<RequireAuth><JoinPage /></RequireAuth>} />
      <Route path="/agent/:token" element={<RequireAuth><AgentSharePage /></RequireAuth>} />
      <Route path="/room/:code" element={<RequireAuth><RoomRoute /></RequireAuth>} />
      <Route path="/contact-sales" element={<ContactSalesPage />} />

      {/* सार्वजनिक नीति पेज: Razorpay की जाँच और ग्राहक के लिए। बिना लॉग-इन के खुलते हैं। */}
      <Route path="/terms" element={<PolicyPage kind="terms" />} />
      <Route path="/privacy" element={<PolicyPage kind="privacy" />} />
      <Route path="/refund" element={<PolicyPage kind="refund" />} />
      <Route path="/contact" element={<PolicyPage kind="contact" />} />
      <Route path="/delete-account" element={<PolicyPage kind="delete" />} />
      <Route path="/faq" element={<FaqPage />} />
      <Route path="/api-docs" element={<ApiDocsPage />} />
      <Route path="/share/:token" element={<SharePage />} />
      <Route path="/tools/:slug" element={<ToolPage />} />

      {/* English public pages (/en...). Hindi-English ke jode seo.ts ke PAGE_PAIRS mein hain (hreflang). */}
      <Route path="/en" element={<HomeGateEn />} />
      <Route path="/en/faq" element={<FaqPage lang="en" />} />
      <Route path="/en/work" element={<SitelinkPage content={WORK_EN} />} />
      <Route path="/extension-auth" element={<ExtensionAuthPage />} />
      <Route path="/en/studio" element={<SitelinkPage content={STUDIO_EN} />} />
      <Route path="/en/create-ai-agent" element={<SitelinkPage content={CREATE_AGENT_EN} />} />
      <Route path="/en/explore-ai-agents" element={<SitelinkPage content={EXPLORE_AGENTS_EN} />} />
      <Route path="/en/how-it-works" element={<SitelinkPage content={HOW_IT_WORKS_EN} />} />
      <Route path="/en/ai-agents-for-business" element={<SitelinkPage content={BUSINESS_EN} />} />
      <Route path="/en/pricing" element={<SitelinkPage content={PRICING_EN} />} />
      <Route path="/en/about" element={<SitelinkPage content={ABOUT_EN} />} />
      <Route path="/en/tools/:slug" element={<ToolPage lang="en" />} />
      <Route path="/product-title-generator" element={<ToolPage slug="product-title-generator" />} />
      <Route path="/product-photo-white-background" element={<ToolPage slug="product-photo-white-background" />} />
      <Route path="/dukan-offer-poster-maker" element={<ToolPage slug="dukan-offer-poster-maker" />} />
      <Route path="/whatsapp-payment-reminder" element={<ToolPage slug="whatsapp-payment-reminder" />} />

      {/* ईमेल के रीसेट लिंक से खुलता है। */}
      <Route path="/reset-password" element={<ResetPasswordPage />} />

      <Route
        path="/usage"
        element={
          <RequireAuth>
            <UsagePage />
          </RequireAuth>
        }
      />
      <Route
        path="/gallery"
        element={
          <RequireAuth>
            <GalleryPage />
          </RequireAuth>
        }
      />
      <Route
        path="/plugins"
        element={
          <RequireAuth>
            <AppsPage />
          </RequireAuth>
        }
      />
      <Route
        path="/admin/reviews"
        element={
          <RequireAuth>
            <AdminAppReviewsPage />
          </RequireAuth>
        }
      />
      <Route
        path="/admin/verification"
        element={
          <RequireAuth>
            <AdminVerificationPage />
          </RequireAuth>
        }
      />
      <Route
        path="/partner"
        element={
          <RequireAuth>
            <PartnerPage />
          </RequireAuth>
        }
      />
      <Route
        path="/schedule"
        element={
          <RequireAuth>
            <FeatureGate name="schedule">
              <SchedulePage />
            </FeatureGate>
          </RequireAuth>
        }
      />
      <Route
        path="/notebook"
        element={
          <RequireAuth>
            <NotebookPage />
          </RequireAuth>
        }
      />
      <Route
        path="/qr"
        element={
          <RequireAuth>
            <FeatureGate name="qr_refer">
              <QrPage />
            </FeatureGate>
          </RequireAuth>
        }
      />
      <Route
        path="/apps"
        element={
          <RequireAuth>
            <AppsPage />
          </RequireAuth>
        }
      />
      <Route
        path="/projects"
        element={
          <RequireAuth>
            <ProjectsPage />
          </RequireAuth>
        }
      />
      <Route
        path="/settings"
        element={
          <RequireAuth>
            <SettingsPage />
          </RequireAuth>
        }
      />

      <Route path="/" element={<HomeGate />} />
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
    </ConsentGate>
    </Suspense>
    </>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppRoutes />
    </AuthProvider>
  );
}