// Share link ke pure helpers: token, UUID, aur snapshot (sirf text, limit, khaali hatana).
import { describe, expect, it } from "vitest";
import { buildSnapshot, isShareToken, isUuid, newShareToken, SHARE_MAX_MESSAGES } from "../src/share";

describe("newShareToken", () => {
  it("24 characters, base64url, aur har baar alag", () => {
    const a = newShareToken();
    const b = newShareToken();
    expect(a).toMatch(/^[A-Za-z0-9_-]{24}$/);
    expect(isShareToken(a)).toBe(true);
    expect(a).not.toBe(b);
  });
  it("fixed bytes par deterministic", () => {
    expect(newShareToken(new Uint8Array(18))).toBe("AAAAAAAAAAAAAAAAAAAAAAAA");
  });
});

describe("isShareToken", () => {
  it("chhota ya ajeeb token reject", () => {
    expect(isShareToken("short")).toBe(false);
    expect(isShareToken("abc/def/ghi/jkl/mno/pqr")).toBe(false);
    expect(isShareToken("ok-token-of-enough-length-1")).toBe(true);
  });
});

describe("isUuid", () => {
  it("valid UUID", () => {
    expect(isUuid("123e4567-e89b-12d3-a456-426614174000")).toBe(true);
    expect(isUuid("not-a-uuid")).toBe(false);
  });
});

describe("buildSnapshot", () => {
  it("khaali sandesh aur ajeeb role hata deta hai", () => {
    const snap = buildSnapshot([
      { role: "user", content: "  नमस्ते  " },
      { role: "assistant", content: "   " },
      { role: "system", content: "secret prompt" },
      { role: "assistant", content: "नमस्ते!" },
    ]);
    expect(snap.messages).toEqual([
      { role: "user", content: "नमस्ते" },
      { role: "assistant", content: "नमस्ते!" },
    ]);
    expect(snap.truncated).toBe(false);
  });

  it("limit से ज़्यादा हो तो truncated", () => {
    const rows = Array.from({ length: SHARE_MAX_MESSAGES + 5 }, (_, i) => ({ role: "user", content: `m${i}` }));
    const snap = buildSnapshot(rows);
    expect(snap.messages).toHaveLength(SHARE_MAX_MESSAGES);
    expect(snap.truncated).toBe(true);
  });
});
