import { describe, expect, it } from "vitest";
import { newsTopicFor } from "./newsTopic";

describe("newsTopicFor", () => {
  it("kanooni agent ko kanooni khabar", () => {
    expect(newsTopicFor("कानूनी सलाहकार, वकील जैसा जवाब दे")).toBe("legal");
  });
  it("share market agent ko ab bhi general khabar (financial topic hata diya)", () => {
    expect(newsTopicFor("Stock market analyst")).toBe("general");
  });
  it("student agent ko ab bhi general khabar (study topic hata diya)", () => {
    expect(newsTopicFor("परीक्षा और पढ़ाई में मदद")).toBe("general");
  });
  it("kuch na mile to general", () => {
    expect(newsTopicFor("कुछ भी पूछें")).toBe("general");
  });
});
