import { describe, expect, it } from "vitest";
import { dataExportToText, plainText } from "./dataExportText";

describe("dataExportToText", () => {
  const out = dataExportToText({
    exported_at: "2026-12-30T08:00:00.000Z",
    account: { user_id: "u1", email: "a@b.com" },
    profile: { display_name: "Raja", language: "hi", memory_enabled: true, created_at: "2026-12-01T00:00:00Z" },
    subscription: null,
    conversations: [{ id: "c1", title: "दुकान का पोस्टर", created_at: "2026-12-02T00:00:00Z" }],
    messages: [
      { role: "user", content: "पोस्टर बनाओ", created_at: "2026-12-02T00:00:00Z" },
      { role: "assistant", content: "ज़रूर।", created_at: "2026-12-02T00:00:05Z" },
    ],
    memories: [{ content: "दुकान का नाम Sthamly Store है", created_at: "2026-12-03T00:00:00Z" }],
    usage: [{ feature: "chat" }],
    truncated: { conversations: false, messages: true },
  });

  it("asli data saaf shabdon mein likhta hai", () => {
    expect(out).toContain("ईमेल: a@b.com");
    expect(out).toContain("नाम: Raja");
    expect(out).toContain("दुकान का नाम Sthamly Store है");
    expect(out).toContain("दुकान का पोस्टर");
    expect(out).toContain("पोस्टर बनाओ");
    expect(out).toContain("मुफ़्त योजना");
  });

  it("JSON ya code jaisa kuch nahi likhta", () => {
    expect(out).not.toMatch(/[{}\[\]]/);
    expect(out).not.toContain('"');
    expect(out).not.toContain("user_id");
    expect(out).not.toContain("display_name");
  });

  it("truncated hone par note dikhata hai", () => {
    expect(out).toContain("कुछ बातचीत इस फ़ाइल में पूरी नहीं");
  });
});

describe("plainText", () => {
  it("markdown nishan hata deta hai", () => {
    const out = plainText("### 1. शुरुआत\n* **जन्म:** 1957\n`code` और *तिरछा* [लिंक](https://a.com)");
    expect(out).toBe("1. शुरुआत\n• जन्म: 1957\ncode और तिरछा लिंक (https://a.com)");
  });
  it("khali ya null value par dash", () => {
    expect(plainText(null)).toBe("—");
  });
});
