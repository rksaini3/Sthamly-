import { describe, expect, it } from "vitest";
import { chipsFor, NEXT_CHIPS } from "./chatUtils";

describe("chipsFor", () => {
  it("lamba jawab par chips deta hai, PDF wala pehla", () => {
    const out = chipsFor("न्यूटन का गति नियम ".repeat(10));
    expect(out).toEqual(NEXT_CHIPS);
    expect(out?.[0]?.text).toBe("iska pdf bana do");
  });
  it("chhota ya error jawab par chips nahi", () => {
    expect(chipsFor("ठीक है")).toBeUndefined();
    expect(chipsFor("लंबा ".repeat(80) + " [कोड: model_error]")).toBeUndefined();
  });
});
