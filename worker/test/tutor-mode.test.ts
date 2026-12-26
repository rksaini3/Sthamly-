// College tutor mode: news nahi, aur mode list mein maujood.
import { describe, expect, it } from "vitest";
import { CHAT_MODES, newsAllowedFor } from "../src/routes/chat";

describe("tutor mode", () => {
  it("CHAT_MODES mein tutor hai", () => {
    expect((CHAT_MODES as readonly string[]).includes("tutor")).toBe(true);
  });
  it("tutor mein khabar nahi, baaki modes mein khabar chalti hai", () => {
    expect(newsAllowedFor("tutor")).toBe(false);
    expect(newsAllowedFor("science")).toBe(true);
    expect(newsAllowedFor("general")).toBe(true);
  });
});
