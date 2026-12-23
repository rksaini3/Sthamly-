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
  it("auto mein Roman Hinglish -> hinglish", () => {
    expect(replyLanguageFor(q, "auto", "hi")).toBe("hinglish");
  });
  it("auto mein English -> en, Devanagari -> hi", () => {
    expect(replyLanguageFor("What is the DPDP Act?", "auto", "hi")).toBe("en");
    expect(replyLanguageFor("DPDP कानून क्या है", "auto", "en")).toBe("hi");
  });
  it("pakka chunav message se nahi badalta", () => {
    expect(replyLanguageFor(q, "en", "en")).toBe("en");
    expect(replyLanguageFor("What is the DPDP Act?", "hi", "hi")).toBe("hi");
  });
});
