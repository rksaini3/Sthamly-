import { describe, expect, it } from "vitest";
import { looksLikeAppTask } from "../src/composio/toolLoop";

describe("connect wale Hinglish vaakya", () => {
  it("'jod lo' se app-kaam pehchaana jaata hai, jab juda hua app dusra ho", () => {
    expect(looksLikeAppTask("Gmail jod lo", ["notion"])).toBe(true);
  });
  it("'connect' shabd bhi app-kaam hai", () => {
    expect(looksLikeAppTask("gmail connect karo", ["notion"])).toBe(true);
  });
  it("saadhaarn baat par app-kaam nahi", () => {
    expect(looksLikeAppTask("aaj mausam kaisa hai", ["notion"])).toBe(false);
  });
});

describe("typo wale schedule/jod phrases", () => {
  it("'shedule ker do' aur 'jod lo' app-kaam pehchante hain", () => {
    expect(looksLikeAppTask("Google calender jod lo 5 tareekh ko paper hai shedule ker do", ["googlecalendar"])).toBe(true);
  });
});
