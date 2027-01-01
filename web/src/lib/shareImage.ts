// Tasveer seedha phone ke share sheet mein bhejta hai. Free plan par watermark wali tasveer jaati hai.
// Return true: share ho gaya, ya user ne band kiya. false: browser mein share nahi, ya kuch fail hua (viewer kholo).
import { watermarkBlob } from "./watermark";

export async function shareImage(src: string, alt: string, watermark: boolean): Promise<boolean> {
  const nav = navigator as Navigator & { canShare?: (data: { files: File[] }) => boolean };
  if (typeof nav.share !== "function") return false;
  try {
    const blob = watermark ? await watermarkBlob(src) : await (await fetch(src)).blob();
    const file = new File([blob], "sthamly-image.png", { type: blob.type || "image/png" });
    if (nav.canShare?.({ files: [file] })) {
      await nav.share({ files: [file], title: "Sthamly", text: alt });
    } else {
      await nav.share({ title: "Sthamly", text: alt });
    }
    return true;
  } catch (err) {
    // User ne share band kiya to kuch nahi karna
    return err instanceof DOMException && err.name === "AbortError";
  }
}
