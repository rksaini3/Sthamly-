// Sthamly AI Worker: ek jagah card PNG banane ka kaam. Card route aur creation dono yahin se jaate hain.
import type { Env } from "../env";
import fontBold from "../assets/fonts/NotoSansDevanagari_700Bold.ttf";
import fontRegular from "../assets/fonts/NotoSansDevanagari_400Regular.ttf";
import { renderHtmlToPng } from "./browserPng";
import { fontFaceCss, newsCardHtml, statusPosterHtml } from "./htmlCards";

export type CardKind = "news" | "status";

export interface CardInput {
  kind: CardKind;
  headline: string;
  message: string;
  source: string;
  date: string;
}

let fontCssCache: string | null = null;
function fonts(): string {
  if (fontCssCache === null) fontCssCache = fontFaceCss(new Uint8Array(fontRegular), new Uint8Array(fontBold));
  return fontCssCache;
}

// ख़बर कार्ड या status poster ka PNG. Size kind ke hisaab se: news 1080x1080, status 1080x1920.
export async function renderCard(env: Env, input: CardInput): Promise<Uint8Array> {
  if (input.kind === "news") {
    const html = newsCardHtml({ headline: input.headline, source: input.source, date: input.date, fonts: fonts() });
    return renderHtmlToPng(env, html, 1080, 1080);
  }
  const html = statusPosterHtml({ title: input.headline, message: input.message, fonts: fonts() });
  return renderHtmlToPng(env, html, 1080, 1920);
}
