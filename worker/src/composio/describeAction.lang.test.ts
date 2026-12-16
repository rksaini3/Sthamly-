import { describe, expect, it } from "vitest";
import { describeToolAction, detectLang } from "./describeAction";

describe("confirm card language", () => {
  it("Devanagari message ko Hindi, baaki ko English maanta hai", () => {
    expect(detectLang("मेरा 20 दिसंबर को डेंटिस्ट है")).toBe("hi");
    expect(detectLang("My dentist appointment is on 20 Dec")).toBe("en");
  });

  it("English mein card ka title aur labels English mein hain", () => {
    const s = describeToolAction("GOOGLECALENDAR_QUICK_ADD", { text: "Dentist appointment 10am" }, "en");
    expect(s.title).toBe("Add a Google Calendar event");
    expect(s.lines).toContain("Details: Dentist appointment 10am");
  });

  it("Hindi mein card ka title aur labels Hindi mein hain", () => {
    const s = describeToolAction("GOOGLECALENDAR_QUICK_ADD", { text: "डेंटिस्ट अपॉइंटमेंट" }, "hi");
    expect(s.title).toBe("Google Calendar में नया इवेंट जोड़ें");
    expect(s.lines).toContain("विवरण: डेंटिस्ट अपॉइंटमेंट");
  });
});
