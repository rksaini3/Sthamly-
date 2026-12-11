// Sthamly AI web: saved slides HTML se deck JSON aur slide ki images nikalta hai (PPTX ke liye).
// Server ne deck JSON ek non-executable script tag mein rakha hai (id="sthamly-deck").
import type { Deck, DeckSlide } from "./deckToPptx";

export interface ParsedDeck {
  deck: Deck;
  images: Array<string | null>;
}

const SAFE_IMAGE = /^data:image\/(png|jpeg|gif);base64,[A-Za-z0-9+/=]+$/;

function isSlide(value: unknown): value is DeckSlide {
  if (typeof value !== "object" || value === null) return false;
  const v = value as Record<string, unknown>;
  return (
    typeof v.heading === "string" &&
    Array.isArray(v.bullets) &&
    v.bullets.every((b) => typeof b === "string")
  );
}

// Purana ya kharab HTML par null: caller ko saaf bata sakte hain ki PPTX nahi ban sakta.
export function parseDeckFromSlidesHtml(html: string): ParsedDeck | null {
  const doc = new DOMParser().parseFromString(html, "text/html");
  const tag = doc.getElementById("sthamly-deck");
  if (!tag || !tag.textContent) return null;

  let parsed: unknown;
  try {
    parsed = JSON.parse(tag.textContent);
  } catch {
    return null;
  }
  if (typeof parsed !== "object" || parsed === null) return null;
  const p = parsed as Record<string, unknown>;
  if (typeof p.title !== "string" || !Array.isArray(p.slides) || !p.slides.every(isSlide)) return null;

  const slideEls = Array.from(doc.querySelectorAll("section.slide"));
  if (slideEls.length !== p.slides.length) return null;

  const images = slideEls.map((el) => {
    const src = el.querySelector("img")?.getAttribute("src") ?? null;
    return src !== null && SAFE_IMAGE.test(src) ? src : null;
  });

  return { deck: { title: p.title, slides: p.slides }, images };
}
