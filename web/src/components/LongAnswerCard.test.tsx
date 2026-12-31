// @vitest-environment jsdom
import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { LongAnswerCard, LONG_ANSWER_CHARS, isLongAnswer } from "./LongAnswerCard";

describe("isLongAnswer", () => {
  it("500 akshar se kam chhota, barabar ya zyada lamba", () => {
    expect(isLongAnswer("छोटा जवाब")).toBe(false);
    expect(isLongAnswer("क".repeat(LONG_ANSWER_CHARS - 1))).toBe(false);
    expect(isLongAnswer("क".repeat(LONG_ANSWER_CHARS))).toBe(true);
    expect(isLongAnswer("   ")).toBe(false);
  });
});

describe("LongAnswerCard", () => {
  it("label, copy button aur jawab dikhata hai, share button nahi", () => {
    const out = renderToStaticMarkup(
      <LongAnswerCard text="पूरा जवाब">
        <p>पूरा जवाब</p>
      </LongAnswerCard>,
    );
    expect(out).toContain("जवाब</span>");
    expect(out).toContain('aria-label="पूरा जवाब कॉपी करें"');
    expect(out).not.toContain('aria-label="पूरा जवाब शेयर करें"');
    expect(out).toContain("<p>पूरा जवाब</p>");
  });
});
