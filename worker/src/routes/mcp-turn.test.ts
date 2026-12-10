import { describe, expect, it } from "vitest";
import { executeHasWrite } from "./mcp-turn";

describe("executeHasWrite", () => {
  it("read slug par false", () => {
    expect(executeHasWrite({ tools: [{ tool_slug: "GMAIL_FETCH_EMAILS", arguments: {} }] })).toBe(false);
  });
  it("write slug par true", () => {
    expect(executeHasWrite({ tools: [{ tool_slug: "GMAIL_SEND_EMAIL", arguments: {} }] })).toBe(true);
  });
  it("slug na mile to confirm", () => {
    expect(executeHasWrite({ foo: 1 })).toBe(true);
  });
});
