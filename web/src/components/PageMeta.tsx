// Route badalne par us page ke SEO tags set karta hai. Kuch dikhata nahi.

import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { applyPageMeta, pageForPath } from "../lib/seo";

export function PageMeta() {
  const { pathname } = useLocation();

  useEffect(() => {
    applyPageMeta(pageForPath(pathname));
  }, [pathname]);

  return null;
}