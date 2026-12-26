// Purane Hindi fonts (Kruti Dev 010) mein likha PDF text ASCII akshar hota hai: "jk/kk je.k" = "राधा रमण".
// Ye sirf wahi shabd badalta hai jinmein Kruti Dev ke khaas nishan hon; English shabd jaise hain waise rehte hain.
import { toUnicode } from "legacy-fonts-to-unicode/krutidev";

const LEGACY_MARKER = /^(vk|Hk|izk)|'k|\[k|Ø|k;|z;|j\.k|\.k|\/k|[a-z]Q|Q[a-z]/;
const DEVANAGARI = /[\u0900-\u097F]/;

// Page ke text mein har shabd ko dekhta hai. Kruti Dev wala shabd Unicode mein badalta hai.
export function fixLegacyHindi(text: string): string {
  return text.replace(/\S+/g, (tok) => {
    if (DEVANAGARI.test(tok) || !LEGACY_MARKER.test(tok)) return tok;
    return toUnicode(tok);
  });
}
