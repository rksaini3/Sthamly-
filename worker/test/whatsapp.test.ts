import { describe, expect, it } from "vitest";
import {
  generateLinkCode,
  parseInbound,
  parseLinkCode,
  splitForWhatsApp,
  verifySignature,
  WA_TEXT_MAX,
} from "../src/whatsapp";

async function sign(secret: string, body: string): Promise<string> {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(body));
  return "sha256=" + Array.from(new Uint8Array(sig)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

describe("verifySignature", () => {
  it("valid signature pass hoti hai", async () => {
    const body = '{"a":1}';
    expect(await verifySignature("secret", body, await sign("secret", body))).toBe(true);
  });
  it("galat secret ya badli body fail hoti hai", async () => {
    const body = '{"a":1}';
    const header = await sign("secret", body);
    expect(await verifySignature("other", body, header)).toBe(false);
    expect(await verifySignature("secret", '{"a":2}', header)).toBe(false);
  });
  it("header na ho ya shape galat ho to false", async () => {
    expect(await verifySignature("secret", "x", null)).toBe(false);
    expect(await verifySignature("secret", "x", "md5=abc")).toBe(false);
  });
});

describe("parseInbound", () => {
  const wrap = (messages: unknown[]) => ({
    object: "whatsapp_business_account",
    entry: [{ changes: [{ field: "messages", value: { messages } }] }],
  });

  it("text, audio, image aur other types alag karta hai", () => {
    const out = parseInbound(
      wrap([
        { from: "919999999999", id: "m1", type: "text", text: { body: "hi" } },
        { from: "919999999999", id: "m2", type: "audio", audio: { id: "a1", mime_type: "audio/ogg; codecs=opus" } },
        { from: "919999999999", id: "m3", type: "image", image: { id: "i1", mime_type: "image/jpeg", caption: "ye kya hai" } },
        { from: "919999999999", id: "m4", type: "sticker" },
      ]),
    );
    expect(out.map((m) => m.kind)).toEqual(["text", "audio", "image", "other"]);
    expect(out[0]?.text).toBe("hi");
    expect(out[1]?.mediaId).toBe("a1");
    expect(out[2]?.caption).toBe("ye kya hai");
  });

  it("status updates aur galat shape chhod deta hai", () => {
    expect(parseInbound({ entry: [{ changes: [{ value: { statuses: [{ id: "x" }] } }] }] })).toEqual([]);
    expect(parseInbound(null)).toEqual([]);
    expect(parseInbound("junk")).toEqual([]);
  });
});

describe("parseLinkCode", () => {
  it("LINK ke saath 6 ank pehchanta hai", () => {
    expect(parseLinkCode("LINK 123456")).toBe("123456");
    expect(parseLinkCode("  link   654321 ")).toBe("654321");
  });
  it("galat format par null", () => {
    expect(parseLinkCode("LINK 12345")).toBeNull();
    expect(parseLinkCode("hello LINK 123456")).toBeNull();
    expect(parseLinkCode("123456")).toBeNull();
  });
});

describe("generateLinkCode", () => {
  it("hamesha 6 ank ka string", () => {
    for (let i = 0; i < 50; i++) expect(generateLinkCode()).toMatch(/^[0-9]{6}$/);
  });
});

describe("splitForWhatsApp", () => {
  it("chhota text ek hi tukda", () => {
    expect(splitForWhatsApp("नमस्ते")).toEqual(["नमस्ते"]);
    expect(splitForWhatsApp("   ")).toEqual([]);
  });
  it("lamba text har tukde ko seema ke andar rakhta hai aur kuch nahi khota", () => {
    const text = Array.from({ length: 900 }, (_, i) => `line ${i}`).join("\n");
    const parts = splitForWhatsApp(text);
    expect(parts.length).toBeGreaterThan(1);
    for (const p of parts) expect(p.length).toBeLessThanOrEqual(WA_TEXT_MAX);
    expect(parts.join("\n").replace(/\s+/g, " ")).toContain("line 899");
  });
});
