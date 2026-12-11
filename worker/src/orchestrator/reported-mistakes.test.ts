// Sthamly: jo galatiyan user ne batayi hain, unki suchi. Har PR par ye test chalta hai,
// taaki koi purani galti dobara na aaye. Naya case jodna ho to yahan ek entry jodein.
import { describe, expect, it } from "vitest";
import { designIntentPlan, guessPlanFromKeywords } from "./planner";

// Keyword layer (model fail ya model "chat" bole, dono par bachav).
describe("reported mistakes: keyword routing", () => {
  it("janmdin status poster bina 'बनाओ' ke bhi website bane, JSON chat nahi", () => {
    const msg = "दोस्त का जन्मदिन स्टेटस पोस्टर\nदोस्त का नाम: राजा सैनी\nभाषा: हिंदी";
    expect(designIntentPlan(msg)?.steps[0]?.kind).toBe("website");
  });

  it("'बनाओ' ke saath gift/ghumti ring website banaye", () => {
    const msg = "मेरे दोस्त की शादी के लिए घूमती हुई रिंग वाला गिफ्ट बनाओ";
    expect(guessPlanFromKeywords(msg)?.steps[0]?.kind).toBe("website");
  });

  it("niveesh siddhant sikhane wala sawal chat hi rahe (calculator khulne wala tool nahi)", () => {
    const msg = "वॉरेन बफेट जैसा निवेश सिद्धांत सिखाओ";
    expect(guessPlanFromKeywords(msg)).toBeNull();
    expect(designIntentPlan(msg)).toBeNull();
  });

  it("design shabd wala sirf sawal chat rahe", () => {
    expect(designIntentPlan("मेरा जन्मदिन कब है?")).toBeNull();
  });
});
