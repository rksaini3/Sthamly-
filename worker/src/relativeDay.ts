// "कल", "परसों", "नरसों" jaise sawal ke liye din aur tareekh code se nikalte hain (IST ke hisaab se),
// taaki model ko din khud ginne na pade. Model sirf in tayyar baaton ko jawab mein likhta hai।

const WEEKDAYS_HI = ["रविवार", "सोमवार", "मंगलवार", "बुधवार", "गुरुवार", "शुक्रवार", "शनिवार"];
const MONTHS_HI = ["जनवरी", "फ़रवरी", "मार्च", "अप्रैल", "मई", "जून", "जुलाई", "अगस्त", "सितंबर", "अक्टूबर", "नवंबर", "दिसंबर"];

// Message mein kal / parson / narson (ya tomorrow / day after tomorrow) hai to true.
const RELATIVE_DAY_RE = /कल|परसों|परसो|नरसों|नर्सों|नरसो|tomorrow|day after/i;

export function isRelativeDayQuestion(message: string): boolean {
  return RELATIVE_DAY_RE.test(message);
}

// IST ki aaj ki Y-M-D aur din (0=Ravivaar). Date ko UTC mein rakhte hain, taaki din ka hisaab timezone se na bigde.
function istParts(now: Date): { y: number; m: number; d: number } {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);
  const get = (t: string) => Number(parts.find((p) => p.type === t)?.value);
  return { y: get("year"), m: get("month"), d: get("day") };
}

function addDays(base: { y: number; m: number; d: number }, n: number): Date {
  return new Date(Date.UTC(base.y, base.m - 1, base.d + n));
}

function describe(date: Date): string {
  return `${date.getUTCDate()} ${MONTHS_HI[date.getUTCMonth()]} ${date.getUTCFullYear()}, ${WEEKDAYS_HI[date.getUTCDay()]}`;
}

// Model ke liye saaf fact-line. Sawal relative din ka na ho to null.
export function relativeDayNote(message: string, now: Date = new Date()): string | null {
  if (!isRelativeDayQuestion(message)) return null;
  const base = istParts(now);
  const today = addDays(base, 0);
  return (
    `तारीखों का तैयार हिसाब (भारत का समय): आज ${describe(today)}। `
    + `कल ${describe(addDays(base, 1))}। `
    + `परसों ${describe(addDays(base, 2))}। `
    + `नरसों ${describe(addDays(base, 3))}। `
    + "जवाब में आज, कल, परसों और नरसों तीनों के दिन और तारीख साफ़ लिखो। सिर्फ़ आज का दिन मत बताओ।"
  );
}
