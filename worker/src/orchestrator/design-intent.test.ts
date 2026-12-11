import { describe, expect, it } from "vitest";
import { designIntentPlan } from "./planner";

describe("designIntentPlan", () => {
  it("janmdin status poster (naam/bhasha wale) website plan banata hai", () => {
    const plan = designIntentPlan("दोस्त का जन्मदिन स्टेटस पोस्टर\nदोस्त का नाम: राजा सैनी\nभाषा: हिंदी");
    expect(plan?.route).toBe("create");
    expect(plan?.steps[0]?.kind).toBe("website");
  });
  it("सिर्फ़ सवाल पर null", () => {
    expect(designIntentPlan("मेरा जन्मदिन कब है?")).toBeNull();
    expect(designIntentPlan("कार्ड का मतलब क्या होता है")).toBeNull();
  });
});
