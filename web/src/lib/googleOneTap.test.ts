// @vitest-environment node
import { describe, expect, it } from "vitest";
import { randomNonce, sha256Hex } from "./googleOneTap";

describe("googleOneTap nonce", () => {
  it("SHA-256 sahi hai (abc ka maanak hash)", async () => {
    expect(await sha256Hex("abc")).toBe("ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
  });
  it("random nonce 32 hex akshar ka, har baar alag", () => {
    const a = randomNonce();
    const b = randomNonce();
    expect(a).toMatch(/^[0-9a-f]{32}$/);
    expect(a).not.toBe(b);
  });
});
