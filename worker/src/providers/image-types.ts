// Sthamly AI Worker: tasveer ke shared types (input aur output). Kisi provider ka naam nahi.
// Image edit: Cloudflare FLUX.2 klein. Background: bria. Photo sawal: Cloudflare vision, fallback OpenRouter.

export const ALLOWED_OUTPUT_MIME = ["image/png", "image/jpeg", "image/webp"] as const;
export type OutputMime = (typeof ALLOWED_OUTPUT_MIME)[number];

export interface InputImage {
  // Sirf "image/jpeg", "image/png" ya "image/webp".
  mimeType: "image/jpeg" | "image/png" | "image/webp";
  // Base64 bytes, bina "data:" prefix ke.
  base64: string;
}

export interface EditedImage {
  bytes: ArrayBuffer;
  mimeType: OutputMime;
  // Model ka chhota text (agar koi ho). Client ko dikhane ke liye.
  text: string | null;
}
