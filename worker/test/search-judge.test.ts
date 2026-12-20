// Search judge: model ka YES/NO. Chhota sawal, error, aur NO par search nahi.
import { describe, expect, it, vi } from "vitest";

const ask = vi.hoisted(() => vi.fn());
vi.mock("../src/providers/groq-text", () => ({ askGroqText: ask }));

import { needsWebSearch, shouldJudgeSearch } from "../src/searchJudge";

const env = {} as any;
const signal = new AbortController().signal;

describe("needsWebSearch", () => {


  it("YES par true", async () => {
    ask.mockResolvedValue("YES");
    expect(await needsWebSearch(env, "चांदी का भाव अभी कितना चल रहा है", signal)).toBe(true);
  });

  it("NO par false", async () => {
    ask.mockResolvedValue("NO");
    expect(await needsWebSearch(env, "कविता लिखो मेरे दोस्त के लिए", signal)).toBe(false);
  });

  it("error par false (chat na ruke)", async () => {
    ask.mockImplementation(() => {
      throw new Error("down");
    });
    expect(await needsWebSearch(env, "आज का मौसम कैसा रहेगा", signal)).toBe(false);
  });

  it("chhote message par judge hi nahi chalta", async () => {
    expect(shouldJudgeSearch("हाय")).toBe(false);
    expect(await needsWebSearch(env, "हाय", signal)).toBe(false);
    expect(ask).not.toHaveBeenCalled();
  });
});
