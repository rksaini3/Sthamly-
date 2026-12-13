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
