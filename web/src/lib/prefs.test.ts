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
      tutorMode: false,
      showNews: true,
    });
  });

  it("showNews: false tabhi jab saaf false likha ho", () => {
    expect(parsePrefs(JSON.stringify({ showNews: false })).showNews).toBe(false);
    expect(parsePrefs(JSON.stringify({})).showNews).toBe(true);
    expect(parsePrefs(JSON.stringify({ showNews: "no" })).showNews).toBe(true);
  });

  it("anjaani value user aur normal banti hai", () => {
    expect(parsePrefs(JSON.stringify({ role: "admin", textSize: "huge", theme: "neon" }))).toEqual(DEFAULT_PREFS);
  });

  it("theme ki sahi value padhi jaati hai", () => {
    expect(parsePrefs(JSON.stringify({ role: "user", textSize: "normal", theme: "eye_care" })).theme).toBe("eye_care");
    expect(parsePrefs(JSON.stringify({ theme: "system" })).theme).toBe("system");
  });

  it("launch rol (general aur onboarding ke chaar) chalte hain, anjaane rol hat jaate hain", () => {
    const raw = JSON.stringify({ roles: ["general", "seller", "nahi", "general", "study"] });
    expect(parsePrefs(raw).roles).toEqual(["general", "seller", "study"]);
  });

  it("akhri chuna hua rol yaad rehta hai, galat ho to null", () => {
    expect(parsePrefs(JSON.stringify({ lastRole: "general" })).lastRole).toBe("general");
    expect(parsePrefs(JSON.stringify({ lastRole: "voice" })).lastRole).toBeNull();
    expect(parsePrefs(JSON.stringify({ lastRole: "seller" })).lastRole).toBe("seller");
    expect(parsePrefs(JSON.stringify({ lastRole: "govt" })).lastRole).toBeNull();
  });

  it("shuruaat mein akhri rol khule, warna pehla; list badle to akhri theek rahe", () => {
    expect(startRole({ ...DEFAULT_PREFS, roles: ["general"], lastRole: "general" })).toBe("general");
    expect(startRole({ ...DEFAULT_PREFS, roles: ["general"], lastRole: null })).toBe("general");
    expect(settleRoles(["general"], "general")).toEqual({ roles: ["general"], lastRole: "general" });
    expect(settleRoles([], null)).toEqual({ roles: DEFAULT_ROLES, lastRole: "general" });
  });

  it("chhupe rol (govt, shop, legal) list se hat jaate hain, onboarding ke rol rehte hain", () => {
    const p = parsePrefs(JSON.stringify({ roles: ["govt", "shop", "seller", "financial"], lastRole: "govt" }));
    expect(p.roles).toEqual(["seller", "financial"]);
    expect(p.lastRole).toBeNull();
  });

  it("naye user ka default ek hi rol hai", () => {
    expect(DEFAULT_ROLES).toEqual(["general"]);
  });

  it("rol khaali ya galat ho to default rol", () => {
    expect(parsePrefs(JSON.stringify({ roles: [] })).roles).toEqual(DEFAULT_ROLES);
    expect(parsePrefs(JSON.stringify({ roles: "seller" })).roles).toEqual(DEFAULT_ROLES);
  });

  it("chhupe rol (shop, legal, govt) nahi chalte, launch rol chalte hain", () => {
    const raw = JSON.stringify({ roles: ["general", "seller", "shop", "creator", "study", "legal", "financial", "govt"] });
    expect(parsePrefs(raw).roles).toEqual(["general", "seller", "creator", "study"]);
  });

  it("launch rol general aur onboarding ke chaar rol hain", () => {
    expect([...LAUNCH_ROLES].sort()).toEqual(["creator", "financial", "general", "seller", "study"]);
  });
});
