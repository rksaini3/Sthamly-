// Sthamly AI web: pehli baar yaad rakhwane ka sawal. Member ki memory on ho aur ek bhi yaad na ho,
// to chat mein ek chhota sawal dikhta hai. Jawab "याद रखो: ..." ban kar server par jaata hai (wahan se save hota hai).
// Browser ka flag sirf ek chhoti suvidha hai: ye pakka nahi ki user ne kya saha hai, server ki memory hi asli hai.

const KEY = "sthamly.memOnboard.v1";
// Ye shabd likhne par kuch save nahi hota.
const SKIP_RE = /^\s*(छोड़ो|छोड़ें|chhodo|skip)\s*[.!]?\s*$/iu;

export function isOnboardDone(): boolean {
  try {
    return window.localStorage.getItem(KEY) === "done";
  } catch {
    // Storage band ho to har baar sawal dikhega, jo chalta hai.
    return false;
  }
}

export function markOnboardDone(): void {
  try {
    window.localStorage.setItem(KEY, "done");
  } catch {
    // Kuch nahi: agli baar dobara poocha jaayega.
  }
}

// Sawal ke baad user ka pehla sandesh. Skip shabd ho to server ko sirf wahi jaata hai, bina "याद रखो" ke.
export function buildSendText(text: string, onboardingActive: boolean): string {
  if (!onboardingActive) return text;
  if (SKIP_RE.test(text)) return text;
  return `याद रखो: ${text}`;
}

export function isSkipWord(text: string): boolean {
  return SKIP_RE.test(text);
}
