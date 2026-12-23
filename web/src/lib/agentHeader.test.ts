import { describe, expect, it } from "vitest";
import { splitAgentName } from "./agentHeader";
import { replyLanguageFor } from "./lang";

describe("splitAgentName", () => {
  it("agent ka naam aur jawab alag karta hai", () => {
    expect(splitAgentName("🤖 Legal Sahayak\n\nJawab")).toEqual({ name: "Legal Sahayak", body: "Jawab" });
  });
  it("bina agent wale jawab ko nahi chhedta", () => {
    expect(splitAgentName("Jawab")).toEqual({ name: null, body: "Jawab" });
  });
});

describe("replyLanguageFor", () => {
  const q = "India mein AI Platforms ke liye DPDP Act, 2023 ke under Legal Compliance.";
  it("Roman Hinglish sawal -> hinglish, app ki bhasha jo bhi ho", () => {
    expect(replyLanguageFor(q, "hi")).toBe("hinglish");
    expect(replyLanguageFor(q, "en")).toBe("hinglish");
  });
  it("English -> en, Hindi -> hi", () => {
    expect(replyLanguageFor("What is the DPDP Act?", "hi")).toBe("en");
    expect(replyLanguageFor("DPDP कानून क्या है", "en")).toBe("hi");
  });
  it("pehchan na ho to app ki bhasha", () => {
    expect(replyLanguageFor("ok", "en")).toBe("en");
  });
});
