// Sthamly AI web: presentation ka structured data (heading, bullets, images) browser mein .pptx file banata hai.
// Server sirf JSON deta hai; file yahin bant hai, to server par koi PPT load nahi.
// Do master (cover aur content) hain, taaki PowerPoint mein theme aur layout ek jagah se badal sakein.

export interface DeckSlide {
  heading: string;
  bullets: string[];
  image_prompt: string | null;
}

export interface Deck {
  title: string;
  slides: DeckSlide[];
}

const SAFE_IMAGE = /^data:image\/(png|jpeg|gif);base64,[A-Za-z0-9+/=]+$/;
const DEVANAGARI = /[ऀ-ॿ]/;

// Hindi (Devanagari) ke liye Nirmala UI (Windows Office mein hota hai); baaki ke liye Arial.
export function fontFor(text: string): string {
  return DEVANAGARI.test(text) ? "Nirmala UI" : "Arial";
}

const INK = "14162E";
const MUTED = "6B6F86";
const NAVY = "14162E";
const ACCENT = "4F46E5";

export async function deckToPptx(deck: Deck, images: ReadonlyArray<string | null>): Promise<Blob> {
  // Library bhari hai, isliye sirf PPTX banane ke waqt load hoti hai (main bundle chhota rehta hai).
  const { default: PptxGenJS } = await import("pptxgenjs");
  const pres = new PptxGenJS();
  pres.layout = "LAYOUT_16x9";
  pres.title = deck.title;
  pres.company = "Sthamly";

  pres.defineSlideMaster({
    title: "COVER",
    background: { color: NAVY },
    objects: [
      { rect: { x: 0.6, y: 4.9, w: 1.2, h: 0.06, fill: { color: ACCENT }, line: { color: ACCENT } } },
      {
        text: {
          text: "Sthamly",
          options: { x: 0.6, y: 5.0, w: 4, h: 0.4, fontFace: "Arial", fontSize: 12, color: "A8ABC8", margin: 0 },
        },
      },
    ],
  });

  pres.defineSlideMaster({
    title: "CONTENT",
    background: { color: "FFFFFF" },
    objects: [
      { rect: { x: 0.6, y: 0.4, w: 0.08, h: 0.7, fill: { color: ACCENT }, line: { color: ACCENT } } },
      { line: { x: 0.6, y: 5.2, w: 8.8, h: 0, line: { color: "E4E5EE", width: 0.75 } } },
      {
        text: {
          text: "Sthamly",
          options: { x: 0.6, y: 5.25, w: 3, h: 0.25, fontFace: "Arial", fontSize: 9, color: MUTED, margin: 0 },
        },
      },
    ],
    slideNumber: { x: 8.9, y: 5.25, w: 0.5, h: 0.25, fontFace: "Arial", fontSize: 9, color: MUTED, align: "right" },
  });

  const cover = pres.addSlide({ masterName: "COVER" });
  cover.addText(deck.title, {
    x: 0.6,
    y: 1.6,
    w: 8.8,
    h: 2.0,
    fontFace: fontFor(deck.title),
    fontSize: 36,
    bold: true,
    color: "FFFFFF",
    valign: "middle",
    margin: 0,
    isTextBox: true,
  });

  deck.slides.forEach((slide, index) => {
    const s = pres.addSlide({ masterName: "CONTENT" });
    s.addText(slide.heading, {
      x: 0.85,
      y: 0.4,
      w: 8.55,
      h: 0.7,
      fontFace: fontFor(slide.heading),
      fontSize: 26,
      bold: true,
      color: INK,
      valign: "middle",
      margin: 0,
      isTextBox: true,
    });

    const image = images[index] ?? null;
    const hasImage = image !== null && SAFE_IMAGE.test(image);
    const textW = hasImage ? 5.2 : 8.8;

    if (slide.bullets.length > 0) {
      s.addText(
        slide.bullets.map((b, j) => ({
          text: b,
          options: { bullet: { indent: 18 }, breakLine: j < slide.bullets.length - 1, fontFace: fontFor(b) },
        })),
        {
          x: 0.6,
          y: 1.4,
          w: textW,
          h: 3.6,
          fontSize: 18,
          color: INK,
          valign: "top",
          paraSpaceAfter: 10,
          margin: 0,
          isTextBox: true,
        },
      );
    }

    if (hasImage) {
      s.addImage({ data: image, x: 6.1, y: 1.4, w: 3.3, h: 3.6, sizing: { type: "contain", w: 3.3, h: 3.6 } });
    }
  });

  const out = await pres.write({ outputType: "blob" });
  return out as Blob;
}
