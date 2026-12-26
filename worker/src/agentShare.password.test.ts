import { describe, expect, it } from "vitest";
import { checkSharePassword, cleanLiveAccess, hashSharePassword } from "./agentShare";

describe("share password", () => {
  it("sahi password pehchanta hai, galat ko nahi", async () => {
    const stored = await hashSharePassword("ramesh1234");
    expect(stored).not.toContain("ramesh1234");
    expect(await checkSharePassword(stored, "ramesh1234")).toBe(true);
    expect(await checkSharePassword(stored, "ramesh9999")).toBe(false);
  });
  it("kharab hash par false", async () => {
    expect(await checkSharePassword("bina-dollar", "x")).toBe(false);
  });
});

describe("cleanLiveAccess", () => {
  it("sirf teen valid modes; baaki sab public", () => {
    expect(cleanLiveAccess("password")).toBe("password");
    expect(cleanLiveAccess("private")).toBe("private");
    expect(cleanLiveAccess("kuch-aur")).toBe("public");
    expect(cleanLiveAccess(undefined)).toBe("public");
  });
});
