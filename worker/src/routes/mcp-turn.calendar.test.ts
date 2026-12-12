import { describe, expect, it } from "vitest";
import { buildSystem, todayIst } from "./mcp-turn";
import { looksLikeAppTask } from "../composio/toolLoop";

const USER_MSG =
  "मेरा कल और परसों से पेपर है मेरा कैलेंडर में सेट कर दो कल ऊपर से याद करा देना गूगल कैलेंडर में सेटकर दो";

describe("calendar request reaches the app route", () => {
  it("treats the reported sentence as an app task even with an empty app list", () => {
    expect(looksLikeAppTask(USER_MSG, ["gmail", "googlecalendar"])).toBe(true);
    expect(looksLikeAppTask(USER_MSG, [])).toBe(true); // "सेट" और "याद" hint se pakda jaata hai
  });
});

describe("todayIst and system date", () => {
  it("gives the IST date, not the UTC one", () => {
    // 2026-12-11 20:00 UTC = 2026-12-12 01:30 IST
    expect(todayIst(new Date("2026-12-11T20:00:00Z"))).toBe("2026-12-12");
  });

  it("puts today's date in the system prompt", () => {
    const sys = buildSystem(["googlecalendar"], new Date("2026-12-11T20:00:00Z"));
    expect(sys).toContain("2026-12-12");
    expect(sys).toContain("कल");
  });
});
