import { describe, expect, it } from "vitest";
import { HOME_TOOLS } from "./homeTools";

describe("study cards", () => {
  it("photo wale ko chhodkar har study card ka prompt teeno bhashaon mein hai", () => {
    const study = HOME_TOOLS.study ?? [];
    expect(study.length).toBeGreaterThan(0);
    for (const card of study) {
      if (card.photo) continue;
      expect(card.prompt.hi.trim().length, card.id).toBeGreaterThan(0);
      expect(card.prompt.hinglish.trim().length, card.id).toBeGreaterThan(0);
      expect(card.prompt.en.trim().length, card.id).toBeGreaterThan(0);
    }
  });
});
