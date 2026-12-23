// Koi popup nahi. Login screen par likha hai ki jaari rakhne ka matlab shartein aur gopniyata niti manna hai;
// login ke baad wahi sahmati server par (version ke saath) chupchap darj ho jaati hai.
import { useEffect } from "react";
import { useAuth } from "../auth/AuthProvider";
import { acceptConsent, fetchConsent } from "../api/consent";

export function ConsentGate({ children }: { children: React.ReactNode }) {
  const { status, getAccessToken } = useAuth();
  const signedIn = status === "signed_in";

  useEffect(() => {
    if (!signedIn) return;
    void (async () => {
      try {
        const token = await getAccessToken();
        if (!token) return;
        const c = await fetchConsent(token);
        if (!c.accepted) await acceptConsent(token, c.version);
      } catch {
        // Darj na ho paya to app nahi rukta; agli baar phir koshish hogi.
      }
    })();
  }, [signedIn, getAccessToken]);

  return <>{children}</>;
}
