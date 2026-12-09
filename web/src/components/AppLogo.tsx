// Sthamly AI web: app ka logo. Worker se blob ke roop mein lete hain (bahar ka host CSP mein nahi hai).
// Logo na mile to naam ka pehla akshar dikhta hai.

import { useEffect, useState } from "react";
import { API_BASE } from "../lib/apiBase";

interface Props {
  slug: string;
  name: string;
  hasLogo: boolean;
}

export function AppLogo({ slug, name, hasLogo }: Props) {
  const [src, setSrc] = useState<string | null>(null);

  useEffect(() => {
    if (!hasLogo) return;
    let objectUrl: string | null = null;
    let cancelled = false;

    async function load(): Promise<void> {
      try {
        const res = await fetch(`${API_BASE}/api/apps/logo?slug=${encodeURIComponent(slug)}`);
        if (!res.ok) return;
        const blob = await res.blob();
        if (cancelled) return;
        objectUrl = URL.createObjectURL(blob);
        setSrc(objectUrl);
      } catch {
        // logo optional hai: fallback akshar dikhega
      }
    }

    void load();
    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [slug, hasLogo]);

  if (src) return <img src={src} alt="" loading="lazy" />;
  return <>{name.slice(0, 1)}</>;
}
