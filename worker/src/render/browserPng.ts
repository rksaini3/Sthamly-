// Sthamly AI Worker: HTML ko PNG mein badalta hai, Cloudflare Browser Rendering (Chrome) se.
// Sirf card/poster ke liye. Har call browser band karta hai (finally mein), taaki session na atke.
import puppeteer from "@cloudflare/puppeteer";

export async function renderHtmlToPng(
  env: { BROWSER: Fetcher },
  html: string,
  width: number,
  height: number,
): Promise<Uint8Array> {
  const browser = await puppeteer.launch(env.BROWSER);
  try {
    const page = await browser.newPage();
    await page.setViewport({ width, height, deviceScaleFactor: 1 });
    await page.setContent(html, { waitUntil: "load" });
    await page.evaluate("document.fonts.ready");
    const shot = await page.screenshot({ type: "png", clip: { x: 0, y: 0, width, height } });
    return new Uint8Array(shot as Uint8Array);
  } finally {
    await browser.close();
  }
}
