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
