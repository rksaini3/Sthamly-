import { describe, expect, it } from "vitest";
import { HOME_TOOLS } from "./homeTools";

describe("Business optimizer card", () => {
  it("seller par budget card chat mein prompt bhejta hai, route nahi", () => {
    const card = HOME_TOOLS.seller.find((t) => t.id === "seller_optimizer");
    expect(card).toBeDefined();
    expect(card?.route).toBeUndefined();
    expect(card?.prompt.hi.length).toBeGreaterThan(0);
    expect(card?.title.hi).toBe("बजट और स्टॉक प्लानर");
  });
});
