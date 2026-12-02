// Har role ke jaroori apps. Ye list server par hai, aur picker mein role ke hisaab se upar dikhti hai।
// Baaki sab Composio ke search se aate hain। Slugs ko Composio ki list se live verify karna hai।

export const ROLES = ["general", "seller", "shop", "creator", "farmer", "study", "legal", "govt", "developer", "research"] as const;
export type Role = (typeof ROLES)[number];

export const FEATURED_BY_ROLE: Record<Role, readonly string[]> = {
  general: ["gmail", "googlecalendar", "googledrive", "googlesheets"],
  seller: ["shopify", "amazon", "flipkart", "meesho", "googlesheets"],
  shop: ["googlesheets", "gmail", "googlecalendar", "whatsapp"],
  creator: ["youtube", "instagram", "canva", "googledrive"],
  study: ["notion", "googledocs", "googlecalendar", "googledrive"],
  legal: ["googledocs", "gmail", "googledrive", "googlecalendar"],
  farmer: ["whatsapp", "googlesheets", "googledrive", "gmail"],
  govt: ["googledrive", "googlecalendar", "gmail", "googlesheets"],
  developer: ["github", "supabase", "vercel", "slack"],
  research: ["notion", "googledocs", "googlesheets", "googledrive"],
};

export function isRole(value: unknown): value is Role {
  return typeof value === "string" && (ROLES as readonly string[]).includes(value);
}

export function featuredFor(role: Role): readonly string[] {
  return FEATURED_BY_ROLE[role];
}
