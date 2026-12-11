// Sthamly AI web: presentation ka structured data (heading, bullets, images) browser mein .pptx file banata hai.
// Server sirf JSON deta hai; file yahin bant hai, to server par koi PPT load nahi.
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

// images[i] = slide i ki image (data URI), ya null. Sirf png, jpeg, gif allowed.
export async function deckToPptx(deck: Deck, images: ReadonlyArray<string | null>): Promise<Blob> {
  // Library bhari hai, isliye sirf PPTX banane ke waqt load hoti hai (main bundle chhota rehta hai).
  const { default: PptxGenJS } = await import("pptxgenjs");
  const pres = new PptxGenJS();
  pres.layout = "LAYOUT_16x9";
  pres.title = deck.title;

  const cover = pres.addSlide();
  cover.background = { color: "14162E" };
  cover.addText(deck.title, {
    x: 0.6,
    y: 1.8,
    w: 8.8,
    h: 1.6,
    fontFace: "Arial",
    fontSize: 34,
    bold: true,
    color: "FFFFFF",
    align: "center",
    valign: "middle",
    isTextBox: true,
  });

  deck.slides.forEach((slide, index) => {
    const s = pres.addSlide();
    s.background = { color: "FFFFFF" };
    s.addText(slide.heading, {
      x: 0.6,
      y: 0.4,
      w: 8.8,
      h: 0.9,
      fontFace: "Arial",
      fontSize: 26,
      bold: true,
      color: "14162E",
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
          options: { bullet: true, breakLine: j < slide.bullets.length - 1 },
        })),
        {
          x: 0.6,
          y: 1.5,
          w: textW,
          h: 3.8,
          fontFace: "Arial",
          fontSize: 18,
          color: "14162E",
          valign: "top",
          paraSpaceAfter: 8,
          isTextBox: true,
        },
      );
    }

    if (hasImage) {
      s.addImage({ data: image, x: 6.1, y: 1.5, w: 3.3, h: 3.8, sizing: { type: "contain", w: 3.3, h: 3.8 } });
    }
  });

  const out = await pres.write({ outputType: "blob" });
  return out as Blob;
}
