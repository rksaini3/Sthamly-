import { describe, expect, it } from "vitest";
import { looksLikeAppTask } from "./toolLoop";

describe("looksLikeAppTask: lamba text", () => {
  const notes = "माँग का नियम: कीमत बढ़ने पर माँग घटती है। लोच बताती है कि बदलाव कितना तीव्र है। ".repeat(8);
  it("pasted notes app task nahi hain", () => {
    expect(looksLikeAppTask(notes + " isko ek ek karke samjhao, list bana do", ["googlecalendar"])).toBe(false);
  });
  it("lambe text mein bhi app ka naam ho to app task", () => {
    expect(looksLikeAppTask(notes + " isko google calendar mein jodo", ["googlecalendar"])).toBe(true);
  });
  it("chhota sandesh pehle jaisa chalta hai", () => {
    expect(looksLikeAppTask("25 तारीख को याद दिला दो", [])).toBe(true);
  });
});

describe("looksLikeAppTask: padhai ka sawal", () => {
  it("'याद रखने की ट्रिक' wala study prompt app task nahi", () => {
    const study = "कल मेरी परीक्षा है। इस टॉपिक की तुरंत तैयारी कराओ: (1) 10 सबसे ज़रूरी बातें, (3) याद रखने की एक आसान ट्रिक या फ़ॉर्मूला, टॉपिक और कक्षा: Class 10 Science, Light";
    expect(looksLikeAppTask(study, ["googlecalendar", "gmail"])).toBe(false);
  });
});
