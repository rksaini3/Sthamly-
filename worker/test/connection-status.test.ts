import { describe, expect, it } from "vitest";
import { connectionStatusText, isConnectionStatusAsk, mentionedToolkits } from "../src/composio/toolLoop";

describe("connection status ask", () => {
  it("pakadta hai: jud gya hai ki nhi", () => {
    expect(isConnectionStatusAsk("Dekho google sheet aur google calender aur gmail jud gya hai ki nhi")).toBe(true);
    expect(isConnectionStatusAsk("Gmail जुड़ा है क्या")).toBe(true);
    expect(isConnectionStatusAsk("is gmail connected?")).toBe(true);
  });
  it("kaam wale message ko nahi pakadta", () => {
    expect(isConnectionStatusAsk("gmail jod do")).toBe(false);
    expect(isConnectionStatusAsk("mere email dikhao")).toBe(false);
    expect(isConnectionStatusAsk("calendar connect karo")).toBe(false);
  });
  it("galat spelling calender pehchanta hai", () => {
    const hit = mentionedToolkits("google sheet aur google calender aur gmail", ["gmail", "googlecalendar", "googlesheets"]);
    expect(hit.sort()).toEqual(["gmail", "googlecalendar", "googlesheets"]);
  });
  it("jude aur na jude apps alag batata hai", () => {
    const t = connectionStatusText(["gmail", "notion"], ["gmail"], "hi");
    expect(t).toContain("✅ Gmail: जुड़ा हुआ है");
    expect(t).toContain("❌ Notion: जुड़ा नहीं है");
  });
  it("app ka naam na ho to sabhi jude apps", () => {
    expect(connectionStatusText([], ["gmail", "googlesheets"], "en")).toBe("Connected apps: Gmail, Google Sheets.");
  });
});
