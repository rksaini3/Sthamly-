// Tutor-naam wale agent ki pehchaan: Tutor / Teacher / Study (Hindi roop bhi).
import { describe, expect, it } from "vitest";
import { isTutorAgentName } from "../src/tutorAgent";
import { newsAllowedFor } from "../src/routes/chat";

describe("tutor agent naam", () => {
  it("Tutor, Teacher, Study aur Hindi roop pehchanta hai", () => {
    expect(isTutorAgentName("Maths Tutor")).toBe(true);
    expect(isTutorAgentName("मेरा ट्यूटर")).toBe(true);
    expect(isTutorAgentName("Science teacher")).toBe(true);
    expect(isTutorAgentName("टीचर बॉट")).toBe(true);
    expect(isTutorAgentName("Exam Study Helper")).toBe(true);
    expect(isTutorAgentName("स्टडी साथी")).toBe(true);
  });

  it("बाकी नाम पर नियम नहीं लगते", () => {
    expect(isTutorAgentName("Shop Helper")).toBe(false);
    expect(isTutorAgentName("दुकान सहायक")).toBe(false);
    expect(isTutorAgentName("")).toBe(false);
    expect(isTutorAgentName(null)).toBe(false);
    expect(isTutorAgentName(undefined)).toBe(false);
  });

  it("tutor naam wale agent par khabar band rehti hai", () => {
    const mode = isTutorAgentName("Maths Tutor") ? "tutor" : "general";
    expect(newsAllowedFor(mode)).toBe(false);
  });
});
