import { describe, expect, it } from "vitest";
import { CREATE_KINDS, isCreateKind } from "../creators";
import { cardInputFromPrompt } from "./create";
import { designIntentPlan } from "../orchestrator/planner";

describe("card kind in create", () => {
  it("is a valid create kind", () => {
    expect(CREATE_KINDS).toContain("card");
    expect(isCreateKind("card")).toBe(true);
  });
});

describe("cardInputFromPrompt", () => {
  it("uses a news card when the prompt mentions ख़बर", () => {
    const out = cardInputFromPrompt("ख़बर: कमल योजना की नई तारीख़। पात्र महिलाएँ आवेदन करें।");
    expect(out.kind).toBe("news");
    expect(out.headline).toBe("ख़बर: कमल योजना की नई तारीख़");
    expect(out.message).toBe("पात्र महिलाएँ आवेदन करें।");
  });

  it("uses a status poster for greetings", () => {
    const out = cardInputFromPrompt("सुप्रभात! आज का दिन शुभ हो");
    expect(out.kind).toBe("status");
    expect(out.headline).toBe("सुप्रभात");
    expect(out.message).toBe("आज का दिन शुभ हो");
  });

  it("clips very long text by characters", () => {
    const out = cardInputFromPrompt("क".repeat(1000));
    expect(Array.from(out.headline)).toHaveLength(180);
    expect(out.message).toBe("");
  });
});

describe("planner: text cards vs websites", () => {
  it("plain hindi status goes to card", () => {
    expect(designIntentPlan("इस विषय पर एक सुंदर हिंदी स्टेटस कार्ड बनाओ: सुप्रभात")?.steps[0]?.kind).toBe("card");
  });
  it("website words keep website", () => {
    expect(designIntentPlan("स्टेटस कार्ड बनाओ, गिफ्ट जैसा एनिमेशन वाला")?.steps[0]?.kind).toBe("website");
  });
});
