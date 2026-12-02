// Sthamly AI web: chameleon UI. Chune hue rol ke hisaab se accent rang badalta hai (CSS: styles/roleTheme.css).
// Bas html par data-chameleon attribute lagta hai. Rol na ho ya voice ho to attribute hata do (default teal).

const CHAMELEON_ROLES = ["shop", "creator", "farmer"] as const;

export function applyChameleon(role: string): void {
  try {
    const root = document.documentElement;
    if ((CHAMELEON_ROLES as readonly string[]).includes(role)) {
      root.dataset.chameleon = role;
    } else {
      delete root.dataset.chameleon;
    }
  } catch {
    // Browser ne dataset na diya to chup: default rang chalega.
  }
}
