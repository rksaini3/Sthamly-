// Sthamly AI Worker: live search ka trigger, jawab ka parse, aur messages mein jodna.
import { describe, expect, it } from "vitest";
import { needsLiveInfo, parseLiveAnswer, withLiveContext } from "../src/providers/web-grounding";

describe("needsLiveInfo", () => {
  it("train, hotel aur price wale sawal live maange jaate hain", () => {
    expect(needsLiveInfo("कानपुर से दिल्ली कल सुबह की सस्ती ट्रेन बताओ")).toBe(true);
    expect(needsLiveInfo("1000 रुपये तक का hotel batao")).toBe(true);
    expect(needsLiveInfo("आज की ख़बर क्या है")).toBe(true);
  });
  it("aam sawal par live search nahi hota", () => {
    expect(needsLiveInfo("मेरे लिए एक ईमेल का ड्राफ़्ट बनाओ")).toBe(false);
    expect(needsLiveInfo("किसी विषय को आसान भाषा में समझाओ")).toBe(false);
  });
});

describe("parseLiveAnswer", () => {
  it("model_output ka text aur url_citation sources nikalta hai", () => {
    const body = {
      steps: [
        { type: "google_search_call", arguments: { queries: ["x"] } },
        {
          type: "model_output",
          content: [
            {
              type: "text",
              text: "12877 गरीब रथ सुबह 05:40 पर निकलती है।",
              annotations: [
                { type: "url_citation", url: "https://example.com/train", title: "Train info" },
                { type: "url_citation", url: "https://example.com/train", title: "dup" },
              ],
            },
          ],
        },
      ],
    };
    const out = parseLiveAnswer(body);
    expect(out?.text).toContain("गरीब रथ");
    expect(out?.sources).toEqual([{ title: "Train info", url: "https://example.com/train" }]);
  });

  it("khaali ya ajeeb jawab par null", () => {
    expect(parseLiveAnswer({})).toBeNull();
    expect(parseLiveAnswer({ steps: [{ type: "model_output", content: [] }] })).toBeNull();
    expect(parseLiveAnswer("text")).toBeNull();
  });

  it("javascript: wale link source mein nahi jaate", () => {
    const body = {
      steps: [
        {
          type: "model_output",
          content: { type: "text", text: "जवाब", annotations: [{ type: "url_citation", url: "javascript:alert(1)" }] },
        },
      ],
    };
    expect(parseLiveAnswer(body)?.sources).toEqual([]);
  });
});

describe("withLiveContext", () => {
  it("system note aakhri user sawal se pehle jodta hai", () => {
    const msgs = [
      { role: "system" as const, content: "base" },
      { role: "user" as const, content: "ट्रेन बताओ" },
    ];
    const out = withLiveContext(msgs, { text: "12877 रवाना 05:40", sources: [{ title: "T", url: "https://a.b" }] });
    expect(out).toHaveLength(3);
    expect(out[1]?.role).toBe("system");
    expect(out[1]?.content).toContain("12877");
    expect(out[1]?.content).toContain("https://a.b");
    expect(out[2]).toEqual({ role: "user", content: "ट्रेन बताओ" });
  });
});
