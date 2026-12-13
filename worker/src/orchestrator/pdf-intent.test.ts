import { describe, expect, it } from "vitest";
import { pdfIntentPlan } from "./planner";

const prior = [
  { role: "user", content: "माँग का नियम समझाओ" },
  { role: "assistant", content: "# माँग का नियम\nकीमत बढ़ने पर माँग घटती है।" },
];

describe("pdfIntentPlan", () => {
  it("iska pdf bana do pichhle jawab se A4 document banata hai", () => {
    const plan = pdfIntentPlan("iska pdf bana do", prior);
    expect(plan?.route).toBe("create");
    expect(plan?.steps[0]?.kind).toBe("website");
    expect(plan?.steps[0]?.prompt).toContain("माँग का नियम");
    expect(plan?.steps[0]?.prompt).toContain("A4");
  });
  it("Hindi mein bhi pakadta hai", () => {
    expect(pdfIntentPlan("इसका पीडीएफ बना दो", prior)).not.toBeNull();
  });
  it("pdf shabd bina banane ke kriya ke chat rehta hai", () => {
    expect(pdfIntentPlan("pdf kya hota hai", prior)).toBeNull();
  });
  it("pichhla jawab na ho tab bhi crash nahi", () => {
    expect(pdfIntentPlan("pdf bana do", [])?.steps[0]?.prompt).toContain("Pichhla jawab nahi mila");
  });
});

describe("pdfIntentPlan: sahi samagri", () => {
  it("status sandesh chhod kar user ke paste kiye notes lega", () => {
    const notes = "अध्याय 1: माँग और पूर्ति। ".repeat(20);
    const plan = pdfIntentPlan("Iska pdf bnao notes ka", [
      { role: "user", content: notes },
      { role: "assistant", content: "आपका काम तैयार है: दस्तावेज़" },
      { role: "user", content: "Isko ek ek kerke samghao" },
    ]);
    expect(plan?.steps[0]?.prompt).toContain("अध्याय 1");
    expect(plan?.steps[0]?.prompt).not.toContain("आपका काम तैयार");
  });
});
