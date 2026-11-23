// Sthamly AI: Capacitor config (Android app ka wrapper).
// Web build (dist/) Android WebView mein chalta hai. API calls Worker par jaati hain, isliye
// androidScheme 'https' rakha hai: origin https://localhost hota hai, jo worker ki ALLOWED_ORIGINS mein pehle se hai.
import type { CapacitorConfig } from "@capacitor/cli";

const config: CapacitorConfig = {
  appId: "com.sthamly.ai",
  appName: "Sthamly AI",
  webDir: "dist",
  server: {
    androidScheme: "https",
  },
};

export default config;
