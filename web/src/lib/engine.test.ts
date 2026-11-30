import { describe, expect, it } from "vitest";
import { gstNoteFor, GST_NOTE, legalNoteFor, LEGAL_DISCLAIMER, shortcutFor } from "./engine";

describe("engine shortcut (Track 4 chip)", () => {
  it("उधार wale sawal par udhaar chip", () => {
    expect(shortcutFor("रमेश से उधार कैसे वापस लें")?.pluginId).toBe("udhaar");
    expect(shortcutFor("baaki kaise vasool karun")?.pluginId).toBe("udhaar");
  });
  it("मुनाफ़ा/margin par profit chip", () => {
    expect(shortcutFor("Meesho par mera munafa kitna hoga")?.pluginId).toBe("profit");
    expect(shortcutFor("margin kaise nikalen")?.pluginId).toBe("profit");
  });
  it("GST par gstrate chip, aur kuch nahi par null", () => {
    expect(shortcutFor("atta par GST kitna hai")?.pluginId).toBe("gstrate");
    expect(shortcutFor("aaj mausam kaisa hai")).toBeNull();
  });
});

describe("engine guardrails", () => {
  it("legal mode mein hi disclaimer", () => {
    expect(legalNoteFor("legal")).toBe(LEGAL_DISCLAIMER);
    expect(legalNoteFor("general")).toBeNull();
  });
  it("GST wale sawal par sandarbh-note", () => {
    expect(gstNoteFor("GST kitna lagega")).toBe(GST_NOTE);
    expect(gstNoteFor("ghar ki safai")).toBeNull();
  });
});
