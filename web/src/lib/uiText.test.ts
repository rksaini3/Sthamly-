// Bhasha ka guard: har shabd teeno bhashaon mein, khaali nahi. Naya shabd adhoora ho to test fail.
import { describe, expect, it } from "vitest";
import { t, type UiKey } from "./uiText";
import { isLangChoice, detectLanguage } from "./lang";

describe("uiText", () => {
  it("t() har bhasha ka sahi shabd deta hai", () => {
    expect(t("en", "newChat")).toBe("New chat");
    expect(t("hi", "newChat")).toBe("नई बातचीत");
    expect(t("hinglish", "newChat")).toBe("Nayi baatcheet");
  });

  it("sidebar ke shabd teeno bhashaon mein hain", () => {
    const sidebarKeys: UiKey[] = [
      "groupToday", "groupWeek", "groupMonth", "groupOlder", "pinnedGroup", "pinOn", "pinOff",
      "deleteChat", "loading", "historyOff", "noChats", "noChatsFound", "showShort", "hideShort",
      "plansTopup", "language", "soon", "usage", "settings", "help", "feedback", "qrReferral",
      "logout", "login", "guest", "free", "comingSoon", "guestHistoryNote", "showMore", "pinnedAria",
      "chatLoading", "composerPlaceholder",
    ];
    for (const key of sidebarKeys) {
      for (const lang of ["hi", "hinglish", "en"] as const) {
        expect(t(lang, key).trim().length, `${key}/${lang}`).toBeGreaterThan(0);
      }
      // English mein Devanagari nahi hona chahiye (glti se Hindi na ghus jaaye)
      expect(/[ऀ-ॿ]/.test(t("en", key)), `${key} en mein Hindi`).toBe(false);
    }
  });

  it("showShort mein {n} badalta hai", () => {
    expect(t("en", "showShort").replace("{n}", "3")).toBe("Show short chats (3)");
  });

  it("isLangChoice: auto bhi sahi chunav hai", () => {
    expect(isLangChoice("auto")).toBe(true);
    expect(isLangChoice("en")).toBe(true);
    expect(isLangChoice("bn")).toBe(false);
  });

  it("detectLanguage: auto ke liye", () => {
    expect(detectLanguage("what is the GST rate for soap")).toBe("en");
    expect(detectLanguage("मुझे GST का रेट बताओ")).toBe("hinglish");
    expect(detectLanguage("मुझे रेट बताओ")).toBe("hi");
    expect(detectLanguage("kya bhav hai")).toBe("hinglish");
  });
});
