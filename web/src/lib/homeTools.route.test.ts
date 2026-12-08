import { describe, expect, it } from "vitest";
import { HOME_TOOLS } from "./homeTools";

describe("Business optimizer card", () => {
  it("seller par budget card hai jo plugins par le jaata hai", () => {
    const card = HOME_TOOLS.seller.find((t) => t.id === "seller_optimizer");
    expect(card).toBeDefined();
    expect(card?.route).toBe("/plugins");
    expect(card?.title.hi).toBe("बजट और स्टॉक प्लानर");
  });
});
