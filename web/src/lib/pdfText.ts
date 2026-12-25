import { fixLegacyHindi } from "./legacyHindi";

// PDF se text browser mein nikalta hai (server par koi PDF parser nahi chalta).
// Scan ki gayi PDF mein text nahi hota; wahan kam akshar nikalte hain, use pehchaan kar saaf sandesh dete hain.

export interface PdfTextResult {
  text: string;
  pages: number;
  scanned: boolean;
}

// Average akshar prati page: is se kam ho to maan lete hain ki PDF scan ki gayi hai.
const SCANNED_CHARS_PER_PAGE = 30;

export async function extractPdfText(file: File): Promise<PdfTextResult> {
  const pdfjs = await import("pdfjs-dist");
  pdfjs.GlobalWorkerOptions.workerSrc = new URL("pdfjs-dist/build/pdf.worker.min.mjs", import.meta.url).toString();
  const doc = await pdfjs.getDocument({ data: await file.arrayBuffer() }).promise;

  const pages: string[] = [];
  let letters = 0;
  for (let i = 1; i <= doc.numPages; i++) {
    const page = await doc.getPage(i);
    const content = await page.getTextContent();
    const raw = content.items.map((item) => ("str" in item ? item.str : "")).join(" ");
    const str = fixLegacyHindi(raw);
    letters += raw.replace(/\s/g, "").length;
    pages.push(str);
  }
  const avg = doc.numPages > 0 ? letters / doc.numPages : 0;
  return {
    text: pages.join("\n\n"),
    pages: doc.numPages,
    scanned: doc.numPages > 0 && avg < SCANNED_CHARS_PER_PAGE,
  };
}
