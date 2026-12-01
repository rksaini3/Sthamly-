// E-commerce platforms jo Composio se connect hote hain। Naya platform = yahan ek entry + ek env secret।
// Ye code kisi ek company par nahi tika: sab ek hi raaste se jaate hain।

export const PLATFORMS = ["shopify", "amazon", "flipkart", "meesho"] as const;
export type Platform = (typeof PLATFORMS)[number];

// Har platform ke liye Composio auth config id ka env naam (wrangler secret).
export const AUTH_CONFIG_ENV: Record<Platform, "COMPOSIO_AUTH_CONFIG_SHOPIFY" | "COMPOSIO_AUTH_CONFIG_AMAZON" | "COMPOSIO_AUTH_CONFIG_FLIPKART" | "COMPOSIO_AUTH_CONFIG_MEESHO"> = {
  shopify: "COMPOSIO_AUTH_CONFIG_SHOPIFY",
  amazon: "COMPOSIO_AUTH_CONFIG_AMAZON",
  flipkart: "COMPOSIO_AUTH_CONFIG_FLIPKART",
  meesho: "COMPOSIO_AUTH_CONFIG_MEESHO",
};

export function isPlatform(value: unknown): value is Platform {
  return typeof value === "string" && (PLATFORMS as readonly string[]).includes(value);
}
