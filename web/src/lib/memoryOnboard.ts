// Sthamly AI web: pehli baar yaad rakhwane ka sawal. Member ki memory on ho, ek bhi yaad na ho,
// aur user ko Sthamly use karte kuch din ho gaye hon, tabhi chat mein ek chhota sawal dikhta hai.
// "अभी नहीं" par sawal ek hafte ke liye chup ho jaata hai, aur jawab dene ya "छोड़ें" par hamesha ke liye band.
// Jawab "याद रखो: ..." ban kar server par jaata hai (wahan se save hota hai).
// Browser ka state sirf ek chhoti suvidha hai: ye pakka nahi ki user ne kya saha hai, server ki memory hi asli hai.

const KEY = "sthamly.memOnboard.v2";
// Purana flag (v1): usme "done" ka matlab tha ki sawal ek baar dikh chuka hai. Wo jawab bhi band maana jaata hai.
const LEGACY_KEY = "sthamly.memOnboard.v1";
// Ye shabd likhne par kuch save nahi hota.
const SKIP_RE = /^\s*(छोड़ो|छोड़ें|chhodo|skip)\s*[.!]?\s*$/iu;

const DAY_MS = 24 * 60 * 60 * 1000;
// Sthamly chalate itne din baad hi sawal poochha jaaye.
export const ASK_AFTER_MS = 2 * DAY_MS;
// "अभी नहीं" ke baad itne din chup rahe, phir dobara poochha jaaye.
export const SNOOZE_MS = 7 * DAY_MS;

interface OnboardState {
  // Pehli baar is browser mein member chat khuli (ms). 0 matlab abhi tak nahi.
  firstSeen: number;
  // Is time se pehle sawal nahi dikhana (ms). 0 matlab koi snooze nahi.
  snoozedUntil: number;
  // Jawab diya ya "छोड़ें" kaha: phir kabhi nahi poochhna.
  done: boolean;
}

const EMPTY: OnboardState = { firstSeen: 0, snoozedUntil: 0, done: false };

function readState(): OnboardState {
  try {
    const raw = window.localStorage.getItem(KEY);
    if (raw !== null) {
      const parsed = JSON.parse(raw) as Partial<OnboardState>;
      return {
        firstSeen: typeof parsed.firstSeen === "number" ? parsed.firstSeen : 0,
        snoozedUntil: typeof parsed.snoozedUntil === "number" ? parsed.snoozedUntil : 0,
        done: parsed.done === true,
      };
    }
    // Purana "done" flag ho to sawal band hi rahe.
    if (window.localStorage.getItem(LEGACY_KEY) === "done") return { ...EMPTY, done: true };
    return EMPTY;
  } catch {
    // Storage band ya kharab ho to kuch save nahi, sawal ka faisla chat par chhod do.
    return EMPTY;
  }
}

function writeState(state: OnboardState): void {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    // Kuch nahi: agli baar dobara poocha jaayega.
  }
}

// Pehli baar chat khulne par time note karo, taaki gino ki kitne din hue.
export function touchOnboardFirstSeen(now: number = Date.now()): void {
  const state = readState();
  if (state.firstSeen !== 0) return;
  writeState({ ...state, firstSeen: now });
}

// Sawal dikhana chahiye ya nahi: jawab na diya ho, snooze khatam ho, aur kaafi din ho gaye hon.
export function shouldAskOnboard(now: number = Date.now()): boolean {
  const state = readState();
  if (state.done) return false;
  if (state.firstSeen === 0) return false;
  if (now - state.firstSeen < ASK_AFTER_MS) return false;
  return now >= state.snoozedUntil;
}

// "अभी नहीं" par: kuch din baad dobara.
export function snoozeOnboard(now: number = Date.now()): void {
  const state = readState();
  writeState({ ...state, snoozedUntil: now + SNOOZE_MS });
}

export function isOnboardDone(): boolean {
  return readState().done;
}

export function markOnboardDone(): void {
  writeState({ ...readState(), done: true });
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
