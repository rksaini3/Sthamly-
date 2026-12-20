import { describe, expect, it } from "vitest";
import { asksForIdentifier, buildSystem } from "../src/routes/mcp-turn";

describe("model ID maange to pakda jaata hai", () => {
  it("screenshot wala jawab", () => {
    expect(
      asksForIdentifier("मुझे उस शीट का स्प्रेडशीट-आईडी चाहिए। कृपया उस शीट की URL से स्प्रेडशीट-आईडी (https://docs.google.com/spreadsheets/d/<SPREADSHEET_ID>/edit) दें"),
    ).toBe(true);
    expect(asksForIdentifier("Please share the spreadsheet ID")).toBe(true);
  });
  it("normal jawab nahi pakda jaata", () => {
    expect(asksForIdentifier("आपका पहला ईमेल: 'Welcome' और शीट में 15 आम लिख दिए।")).toBe(false);
    expect(asksForIdentifier("नई sheet बन गई है, लिंक ऊपर है।")).toBe(false);
  });
  it("system prompt mein ID na maangne ka niyam hai", () => {
    const s = buildSystem(["gmail", "googlesheets"]);
    expect(s).toContain("spreadsheet ID");
    expect(s).toContain("नई sheet/doc बनाओ");
  });
});

import { connectedAlready } from "../src/routes/mcp-turn";

describe("connectedAlready", () => {
  it("jude app par connect link nahi", () => {
    expect(connectedAlready(["gmail"], ["gmail", "googlesheets"])).toBe(true);
    expect(connectedAlready(["gmail", "notion"], ["gmail"])).toBe(false);
    expect(connectedAlready([], ["gmail"])).toBe(false);
  });
  it("system prompt jude app par connect mana karta hai", () => {
    expect(buildSystem(["gmail"])).toContain("MANAGE_CONNECTIONS कभी मत चलाओ");
  });
});
