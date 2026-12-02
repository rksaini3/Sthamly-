import { describe, expect, it } from "vitest";
import { hasAuthParamsIn, hasStoredSessionIn } from "./session-hints";

describe("hasStoredSessionIn", () => {
  const key = "sb-abc-auth-token";
  it("saved session ho to true", () => {
    expect(hasStoredSessionIn({ getItem: (k) => (k === key ? "{}" : null) }, key)).toBe(true);
  });
  it("naya visitor (koi key nahi) to false", () => {
    expect(hasStoredSessionIn({ getItem: () => null }, key)).toBe(false);
  });
  it("storage na ho ya throw kare to false", () => {
    expect(hasStoredSessionIn(null, key)).toBe(false);
    expect(
      hasStoredSessionIn(
        {
          getItem: () => {
            throw new Error("blocked");
          },
        },
        key,
      ),
    ).toBe(false);
  });
});

describe("hasAuthParamsIn", () => {
  it("PKCE code URL mein ho to true", () => {
    expect(hasAuthParamsIn("?code=abc123", "")).toBe(true);
    expect(hasAuthParamsIn("?next=/chat&code=abc", "")).toBe(true);
  });
  it("implicit token hash mein ho to true", () => {
    expect(hasAuthParamsIn("", "#access_token=xyz&type=recovery")).toBe(true);
  });
  it("aam URL par false", () => {
    expect(hasAuthParamsIn("", "")).toBe(false);
    expect(hasAuthParamsIn("?tab=chat", "#top")).toBe(false);
  });
});
