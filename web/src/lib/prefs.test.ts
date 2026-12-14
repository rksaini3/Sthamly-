// Prefs ke tests: galat ya khaali value par default, partner sirf sahi string par, theme sahi padha jaaye.
import { describe, expect, it } from "vitest";
import { DEFAULT_PREFS, DEFAULT_ROLES, LAUNCH_ROLES, parsePrefs, settleRoles, startRole } from "./prefs";

describe("parsePrefs", () => {
  it("khaali ho to default", () => {
    expect(parsePrefs(null)).toEqual(DEFAULT_PREFS);
  });

  it("kharab JSON ho to default", () => {
    expect(parsePrefs("{x")).toEqual(DEFAULT_PREFS);
  });

  it("partner aur large sahi se padhta hai, theme purani settings mein na ho to dark", () => {
    expect(parsePrefs(JSON.stringify({ role: "partner", textSize: "large" }))).toEqual({
      role: "partner",
      textSize: "large",
      theme: "dark",
      roles: DEFAULT_ROLES,
      lastRole: null,
    });
  });

  it("anjaani value user aur normal banti hai", () => {
    expect(parsePrefs(JSON.stringify({ role: "admin", textSize: "huge", theme: "neon" }))).toEqual(DEFAULT_PREFS);
  });

  it("theme ki sahi value padhi jaati hai", () => {
    expect(parsePrefs(JSON.stringify({ role: "user", textSize: "normal", theme: "eye_care" })).theme).toBe("eye_care");
    expect(parsePrefs(JSON.stringify({ theme: "system" })).theme).toBe("system");
  });

  it("chune hue rol sahi padhe jaate hain, galat aur dohraye hue hata diye jaate hain", () => {
    const raw = JSON.stringify({ roles: ["seller", "nahi", "seller", "financial"] });
    expect(parsePrefs(raw).roles).toEqual(["seller", "financial"]);
  });

  it("akhri chuna hua rol yaad rehta hai, galat ho to null", () => {
    expect(parsePrefs(JSON.stringify({ lastRole: "financial" })).lastRole).toBe("financial");
    expect(parsePrefs(JSON.stringify({ lastRole: "voice" })).lastRole).toBeNull();
  });

  it("shuruaat mein akhri rol khule, warna pehla; list badle to akhri theek rahe", () => {
    expect(startRole({ ...DEFAULT_PREFS, roles: ["seller", "financial"], lastRole: "financial" })).toBe("financial");
    expect(startRole({ ...DEFAULT_PREFS, roles: ["seller", "financial"], lastRole: "general" })).toBe("seller");
    expect(settleRoles(["financial"], "seller")).toEqual({ roles: ["financial"], lastRole: "financial" });
    expect(settleRoles(["seller", "financial"], "financial")).toEqual({ roles: ["seller", "financial"], lastRole: "financial" });
    expect(settleRoles([], null)).toEqual({ roles: DEFAULT_ROLES, lastRole: "seller" });
  });

  it("chhupe rol (govt, developer, research, shop, creator) list se hat jaate hain", () => {
    const p = parsePrefs(JSON.stringify({ roles: ["govt", "shop", "developer"], lastRole: "govt" }));
    expect(p.roles).toEqual(DEFAULT_ROLES);
    expect(p.lastRole).toBeNull();
  });

  it("naye user ka default ek hi rol hai", () => {
    expect(DEFAULT_ROLES).toEqual(["seller"]);
  });

  it("rol khaali ya galat ho to default rol", () => {
    expect(parsePrefs(JSON.stringify({ roles: [] })).roles).toEqual(DEFAULT_ROLES);
    expect(parsePrefs(JSON.stringify({ roles: "seller" })).roles).toEqual(DEFAULT_ROLES);
  });

  it("chhupe rol (shop, farmer, legal, govt, developer, research) nahi chalte, launch rol chalte hain", () => {
    const raw = JSON.stringify({ roles: ["general", "seller", "shop", "creator", "study", "legal", "financial", "govt"] });
    expect(parsePrefs(raw).roles).toEqual(["general", "seller", "creator", "study"]);
  });

  it("launch rol: seller (बिज़नेस), financial, general (सामान्य), creator (क्रिएटर), study (पढ़ाई)", () => {
    expect([...LAUNCH_ROLES]).toEqual(["seller", "financial", "general", "creator", "study"]);
  });
});
