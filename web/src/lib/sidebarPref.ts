// Sthamly AI web: desktop sidebar ka "chhota" (sirf icon) wala chunav, is device par yaad rehta hai.
// Ye sirf dikhne ki pasand hai, isliye browser storage theek hai. Storage band ho to default (khula) chalta hai.

const KEY = "sthamly_sidebar_collapsed";

export function readSidebarCollapsed(): boolean {
  try {
    return window.localStorage.getItem(KEY) === "1";
  } catch {
    return false;
  }
}

export function writeSidebarCollapsed(value: boolean): void {
  try {
    window.localStorage.setItem(KEY, value ? "1" : "0");
  } catch {
    // Storage nahi mila: pasand is session tak hi rahegi.
  }
}

// Desktop layout: sidebar hamesha dikhta hai. Mobile (overlay drawer) ki query se ulta, CSS ke breakpoint ke saath.
export function isDesktopLayout(): boolean {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") return false;
  return window.matchMedia("(min-width: 769px) and (pointer: fine), (min-width: 1201px)").matches;
}
