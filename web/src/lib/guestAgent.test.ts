// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from "vitest";
import { clearGuestAgent, readGuestAgent, setGuestAgent } from "./guestAgent";

describe("guest agent (bina login)", () => {
  beforeEach(() => window.localStorage.clear());

  it("naam aur token save hote hain aur wapas milte hain", () => {
    setGuestAgent({ token: "abcdefghijklmnopqrst1234", name: "दुकान सहायक" });
    expect(readGuestAgent()).toEqual({ token: "abcdefghijklmnopqrst1234", name: "दुकान सहायक" });
  });

  it("clear karne par kuch nahi bachta", () => {
    setGuestAgent({ token: "abcdefghijklmnopqrst1234", name: "x" });
    clearGuestAgent();
    expect(readGuestAgent()).toBeNull();
  });

  it("kharab data par null, crash nahi", () => {
    window.localStorage.setItem("sthamly_guest_agent", "{not json");
    expect(readGuestAgent()).toBeNull();
  });
});
