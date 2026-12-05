// Sthamly AI web: formula ko HTML mein badalna (KaTeX). trust:false ka matlab formula se koi link ya script nahi banta.
import katex from "katex";

function escapeText(text: string): string {
  return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

export function renderMath(tex: string, displayMode: boolean): string {
  try {
    return katex.renderToString(tex, {
      displayMode,
      throwOnError: false,
      strict: "ignore",
      trust: false,
      output: "html",
    });
  } catch {
    // Kuch bhi ho, text dikhe, khaali jagah nahi.
    return escapeText(tex);
  }
}
