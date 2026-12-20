import { describe, expect, it } from "vitest";
import { appIntentSystem, parseAppIntent } from "../src/composio/appIntent";

describe("parseAppIntent", () => {
  it("YES / NO samajhta hai", () => {
    expect(parseAppIntent("YES")).toBe(true);
    expect(parseAppIntent(" no. ")).toBe(false);
    expect(parseAppIntent("Yes, it is")).toBe(true);
  });
  it("kuch aur aaye to null", () => {
    expect(parseAppIntent("")).toBeNull();
    expect(parseAppIntent("maybe")).toBeNull();
  });
});

describe("appIntentSystem", () => {
  it("connected apps ki list prompt mein hai", () => {
    expect(appIntentSystem(["googlecalendar", "gmail"])).toContain("googlecalendar, gmail");
  });
});

import { executeHasWrite } from "../src/routes/mcp-turn";

describe("executeHasWrite (padhna confirm card nahi maangta)", () => {
  it("tool_slug, slug ya tool key, teeno se read pehchaana jaata hai", () => {
    expect(executeHasWrite({ tools: [{ tool_slug: "GMAIL_FETCH_EMAILS", arguments: {} }] })).toBe(false);
    expect(executeHasWrite({ tools: [{ slug: "GMAIL_FETCH_EMAILS", arguments: {} }] })).toBe(false);
    expect(executeHasWrite({ tools: [{ tool: "GMAIL_LIST_THREADS" }] })).toBe(false);
  });
  it("tools JSON string ho to bhi padhna confirm nahi maangta (screenshot wali galti)", () => {
    const asString = JSON.stringify([{ tool_slug: "GMAIL_FETCH_EMAILS", arguments: { max_results: 5 } }]);
    expect(executeHasWrite({ tools: asString })).toBe(false);
    expect(executeHasWrite({ tools: JSON.stringify([{ tool_slug: "GMAIL_SEND_EMAIL", arguments: {} }]) })).toBe(true);
  });
  it("likhne wala tool ab bhi confirm maangta hai", () => {
    expect(executeHasWrite({ tools: [{ tool_slug: "GMAIL_SEND_EMAIL", arguments: {} }] })).toBe(true);
    expect(executeHasWrite({ tools: [{ slug: "GOOGLECALENDAR_CREATE_EVENT" }] })).toBe(true);
  });
  it("slug na mile to surakshit side: confirm", () => {
    expect(executeHasWrite({ foo: "bar" })).toBe(true);
  });
});
