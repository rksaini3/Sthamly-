// Touch screen (phone, tablet) par keyboard ka Enter nayi line daalta hai, message nahi bhejta.
// Bhejna upar-teer wale button se hota hai. Computer par Enter bhejta hai (Shift+Enter nayi line).
export function prefersEnterNewline(): boolean {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") return false;
  try {
    return window.matchMedia("(pointer: coarse)").matches && !window.matchMedia("(any-pointer: fine)").matches;
  } catch {
    return false;
  }
}
