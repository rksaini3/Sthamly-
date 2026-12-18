import { describe, expect, it } from "vitest";
import { newsTopicFor } from "./newsTopic";

describe("newsTopicFor", () => {
  it("kanooni agent ko kanooni khabar", () => {
    expect(newsTopicFor("कानूनी सलाहकार, वकील जैसा जवाब दे")).toBe("legal");
  });
  it("share market agent ko bazaar ki khabar", () => {
    expect(newsTopicFor("Stock market analyst")).toBe("financial");
  });
  it("student agent ko padhai ki khabar", () => {
    expect(newsTopicFor("परीक्षा और पढ़ाई में मदद")).toBe("study");
  });
  it("kuch na mile to general", () => {
    expect(newsTopicFor("कुछ भी पूछें")).toBe("general");
  });
});
