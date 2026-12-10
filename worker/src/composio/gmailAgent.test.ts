import { describe, expect, it } from "vitest";
import { storePending, takePending, validEmailArgs } from "./gmailAgent";

function memKv(): KVNamespace {
  const m = new Map<string, string>();
  return {
    get: async (k: string) => m.get(k) ?? null,
    put: async (k: string, v: string) => void m.set(k, v),
    delete: async (k: string) => void m.delete(k),
  } as unknown as KVNamespace;
}

describe("validEmailArgs", () => {
  it("sahi args", () => {
    expect(validEmailArgs({ to: " a@b.co ", subject: "Hi", body: "Namaste" }, "u1")).toEqual({
      userId: "u1",
      to: "a@b.co",
      subject: "Hi",
      body: "Namaste",
    });
  });
  it("galat email, khaali subject ya bahut lamba body reject", () => {
    expect(validEmailArgs({ to: "nahi", subject: "x", body: "y" }, "u")).toBeNull();
    expect(validEmailArgs({ to: "a@b.co", subject: "  ", body: "y" }, "u")).toBeNull();
    expect(validEmailArgs({ to: "a@b.co", subject: "x", body: "y".repeat(5001) }, "u")).toBeNull();
    expect(validEmailArgs(null, "u")).toBeNull();
  });
});

describe("pending draft", () => {
  it("ek hi baar milta hai aur sirf malik ko", async () => {
    const kv = memKv();
    const id = await storePending(kv, { userId: "u1", to: "a@b.co", subject: "S", body: "B" });
    expect(await takePending(kv, id, "u2")).toBeNull();
    expect(await takePending(kv, id, "u1")).toBeNull();
  });
  it("malik ke liye ek baar milta hai", async () => {
    const kv = memKv();
    const id = await storePending(kv, { userId: "u1", to: "a@b.co", subject: "S", body: "B" });
    expect((await takePending(kv, id, "u1"))?.to).toBe("a@b.co");
    expect(await takePending(kv, id, "u1")).toBeNull();
  });
});

import { looksLikeGmail } from "../routes/gmail-turn";

describe("looksLikeGmail", () => {
  it("email wale shabd pakdta hai", () => {
    expect(looksLikeGmail("रमेश को ईमेल लिख दो")).toBe(true);
    expect(looksLikeGmail("send a mail to Ravi")).toBe(true);
  });
  it("aam sawal par Gmail check nahi hota", () => {
    expect(looksLikeGmail("बजट कैसे बनाएँ")).toBe(false);
  });
});
