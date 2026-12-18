import { describe, expect, it } from "vitest";
import { canAssign, canManage, hasSeatRoom, isOrgRole } from "./orgs";

describe("sangathan ki bhoomika", () => {
  it("owner sab badal sakta hai", () => {
    expect(canManage("owner", "owner")).toBe(true);
    expect(canManage("owner", "admin")).toBe(true);
    expect(canAssign("owner", "owner")).toBe(true);
  });

  it("admin owner ya admin ko nahi chhoota aur owner nahi banata", () => {
    expect(canManage("admin", "owner")).toBe(false);
    expect(canManage("admin", "admin")).toBe(false);
    expect(canManage("admin", "member")).toBe(true);
    expect(canAssign("admin", "owner")).toBe(false);
    expect(canAssign("admin", "admin")).toBe(false);
    expect(canAssign("admin", "manager")).toBe(true);
  });

  it("manager aur member kisi ki bhoomika nahi badal sakte", () => {
    expect(canManage("manager", "member")).toBe(false);
    expect(canAssign("member", "member")).toBe(false);
  });
});

describe("seat quota", () => {
  it("quota se kam ho to jagah hai, barabar ho to nahi", () => {
    expect(hasSeatRoom(4, 5)).toBe(true);
    expect(hasSeatRoom(5, 5)).toBe(false);
    expect(hasSeatRoom(0, 0)).toBe(false);
  });
});

describe("isOrgRole", () => {
  it("sirf maanya bhoomikaayen", () => {
    expect(isOrgRole("manager")).toBe(true);
    expect(isOrgRole("superadmin")).toBe(false);
    expect(isOrgRole(undefined)).toBe(false);
  });
});
